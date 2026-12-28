#!/usr/bin/env python3
"""Configure Android edge-to-edge transparent status bar and fixed signing keystore."""
import glob
import os
import shutil

STYLES_PATH = "android/app/src/main/res/values/styles.xml"
GRADLE_PATH = "android/app/build.gradle"
KEYSTORE_SRC = "scripts/hearthglow.p12"
KEYSTORE_DST = "android/app/hearthglow.p12"

STYLES_XML = '''<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="Theme.AppCompat.Light.DarkActionBar">
        <item name="colorPrimary">#f1ecf7</item>
        <item name="colorPrimaryDark">#f1ecf7</item>
        <item name="colorAccent">#9b84be</item>
    </style>
    <style name="AppTheme.NoActionBar" parent="Theme.AppCompat.DayNight.NoActionBar">
        <item name="windowActionBar">false</item>
        <item name="windowNoTitle">true</item>
        <item name="android:background">@null</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
        <item name="android:windowLightStatusBar">true</item>
        <item name="android:windowLightNavigationBar">true</item>
        <item name="android:windowTranslucentStatus">false</item>
        <item name="android:windowDrawsSystemBarBackgrounds">true</item>
    </style>
    <style name="AppTheme.NoActionBarLaunch" parent="Theme.SplashScreen">
        <item name="android:background">@drawable/splash</item>
    </style>
</resources>
'''

def patch_styles():
    os.makedirs(os.path.dirname(STYLES_PATH), exist_ok=True)
    with open(STYLES_PATH, "w", encoding="utf-8") as f:
        f.write(STYLES_XML)
    print("Patched styles.xml")

def patch_main_activity():
    matches = glob.glob("android/app/src/main/java/**/MainActivity.java", recursive=True)
    if not matches:
        print("MainActivity.java not found")
        return
    p = matches[0]
    with open(p, "r", encoding="utf-8") as f:
        src = f.read()
    if "setDecorFitsSystemWindows" not in src:
        src = src.replace(
            "import com.getcapacitor.BridgeActivity;",
            "import android.os.Bundle;\nimport android.graphics.Color;\nimport androidx.core.view.WindowCompat;\nimport com.getcapacitor.BridgeActivity;",
        )
        src = src.replace(
            "public class MainActivity extends BridgeActivity {}",
            "public class MainActivity extends BridgeActivity {\n"
            "    @Override\n"
            "    public void onCreate(Bundle savedInstanceState) {\n"
            "        super.onCreate(savedInstanceState);\n"
            "        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);\n"
            "        getWindow().setStatusBarColor(Color.TRANSPARENT);\n"
            "        getWindow().setNavigationBarColor(Color.TRANSPARENT);\n"
            "    }\n\n"
            "    @Override\n"
            "    public void onBackPressed() {\n"
            "        if (getBridge() != null && getBridge().getWebView() != null) {\n"
            "            getBridge().getWebView().evaluateJavascript(\n"
            "                \"(function(){return !!(window.__hgHandleBack && window.__hgHandleBack());})()\",\n"
            "                val -> {\n"
            "                    if (!\"true\".equals(val)) {\n"
            "                        runOnUiThread(() -> MainActivity.super.onBackPressed());\n"
            "                    }\n"
            "                }\n"
            "            );\n"
            "        } else {\n"
            "            super.onBackPressed();\n"
            "        }\n"
            "    }\n"
            "}",
        )
        with open(p, "w", encoding="utf-8") as f:
            f.write(src)
        print("Patched MainActivity.java")

def patch_signing():
    shutil.copyfile(KEYSTORE_SRC, KEYSTORE_DST)
    with open(GRADLE_PATH, "r", encoding="utf-8") as f:
        g = f.read()
    sig_block = (
        "    signingConfigs {\n"
        "        fixedRelease {\n"
        '            storeFile file("hearthglow.p12")\n'
        '            storePassword "hearthglow-key-2026"\n'
        '            keyAlias "hearthglow"\n'
        '            keyPassword "hearthglow-key-2026"\n'
        '            storeType "PKCS12"\n'
        "        }\n"
        "    }\n"
        "    buildTypes {\n"
        "        debug {\n"
        "            signingConfig signingConfigs.fixedRelease\n"
        "        }"
    )
    if "signingConfigs" not in g:
        g = g.replace("    buildTypes {", sig_block, 1)
        with open(GRADLE_PATH, "w", encoding="utf-8") as f:
            f.write(g)
        print("Patched build.gradle with fixed signing keystore")

MANIFEST_PATH = "android/app/src/main/AndroidManifest.xml"

REQUIRED_PERMS = [
    "android.permission.INTERNET",
    "android.permission.POST_NOTIFICATIONS",
    "android.permission.SCHEDULE_EXACT_ALARM",
    "android.permission.RECEIVE_BOOT_COMPLETED",
    "android.permission.WAKE_LOCK",
    "android.permission.ACCESS_COARSE_LOCATION",
    "android.permission.ACCESS_FINE_LOCATION",
    "android.permission.RECORD_AUDIO",
    "android.permission.MODIFY_AUDIO_SETTINGS",
    "android.permission.VIBRATE",
]

def patch_manifest():
    if not os.path.exists(MANIFEST_PATH):
        print("AndroidManifest.xml not found")
        return
    with open(MANIFEST_PATH, "r", encoding="utf-8") as f:
        xml = f.read()
    added = 0
    for perm in REQUIRED_PERMS:
        if perm not in xml:
            tag = f'    <uses-permission android:name="{perm}" />\n'
            xml = xml.replace("<application", tag + "    <application", 1)
            added += 1
    if added:
        with open(MANIFEST_PATH, "w", encoding="utf-8") as f:
            f.write(xml)
        print(f"Patched AndroidManifest.xml with {added} permissions")

if __name__ == "__main__":
    patch_styles()
    patch_main_activity()
    patch_signing()
    patch_manifest()

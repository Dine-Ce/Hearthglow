import React from "react";
const icons = {
  next: "M4 12H20M14 6L20 12L14 18",
  back: "M20 12H4M10 6L4 12L10 18",
  close: "M6 6L18 18M6 18L18 6",
  check: "M4 12L10 18L20 6",
  down: "M5 9L12 16L19 9",
  spark: "M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z",
  home: "M2 11L12 3L22 11M5 10V21H19V10M10 21V15Q12 12 14 15V21",
  street:
    "M3 10L5 4H19L21 10Q20 14 15 11Q12 14 9 11Q4 14 3 10ZM5 13V21H19V13M10 21V16H14V21M9 10L10 5M15 10L14 5",
  phone:
    "M9 3H15Q19 3 19 7V17Q19 21 15 21H9Q5 21 5 17V7Q5 3 9 3ZM11 17H13M11 6H13",
  pin: "M12 22Q3 14 4 9A8 8 0 0 1 20 9Q21 14 12 22ZM15 10A3 3 0 1 1 9 10A3 3 0 1 1 15 10",
  gear: "M3 7H14M18 7H21M3 17H6M10 17H21M18 7A2 2 0 1 1 14 7A2 2 0 1 1 18 7M10 17A2 2 0 1 1 6 17A2 2 0 1 1 10 17",
  dress: "M9 6A3 3 0 1 1 12 9V11L3 17Q1 19 5 19H19Q23 19 21 17L12 11",
  box: "M3 7L12 3L21 7V17L12 21L3 17ZM3 7L12 11L21 7M12 11V21M8 5L17 9",
  coin: "M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12M12 6Q13 11 17 12Q13 13 12 18Q11 13 7 12Q11 11 12 6Z",
  dice: "M6 4Q3 4 3 7V17Q3 20 6 20H18Q21 20 21 17V7Q21 4 18 4ZM8 8L8 8.8M12 12L12 12.8M16 16L16 16.8",
  save: "M12 3V16M6 10L12 16L18 10M4 15V21H20V15",
  load: "M12 16V3M6 9L12 3L18 9M4 15V21H20V15",
  plus: "M12 4V20M4 12H20",
  leaf: "M4 20Q4 7 19 5Q22 20 6 18M5 19L14 11",
  pen: "M4 20L5 15L17 3L21 7L9 19ZM15 5L19 9",
  heart: "M12 21Q-1 12 4 6Q8 2 12 7Q16 2 20 6Q25 12 12 21Z",
};
export function I({ n, size = 19 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={icons[n]} />
    </svg>
  );
}
export function Logo() {
  return (
    <div className="logo">
      <svg
        viewBox="0 0 42 43"
        width="36"
        height="37"
        aria-hidden="true"
        stroke="#805844"
        strokeWidth="2.1"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <path d="M7 18L20 8L35 19L34 36Q21 39 8 36Z" fill="#fff1ce" />
        <path
          fill="#df8866"
          d="M4 21Q1 19 4 16L18 5Q21 3 24 5L29 10V6H35V14L39 18Q41 23 36 22L21 11L6 22Z"
        />
        <path
          fill="#de7c57"
          stroke="none"
          d="M21 33Q9 25 16 21Q19 19 21 23Q24 19 27 22Q31 26 21 33Z"
        />
        <path d="M34 3Q35 0 38 1" stroke="#d89f64" />
      </svg>
      Hearthglow
    </div>
  );
}
function Cloud({ x, y, s = 1 }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      fill="#fffcf0"
      d="M0 13Q-4 4 9 6Q17-9 28 4Q41 2 40 13Q34 16 0 13"
    />
  );
}
function Pine({ x, y, s = 1, dark = false }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0V-25" stroke="#9e7755" strokeWidth="4" />
      <path
        fill={dark ? "#80a689" : "#a9c490"}
        d="M-14-13Q-21-14-10-27Q-19-27-7-39Q-13-42 0-57Q12-45 8-39Q21-22 11-26Q22-10 14-13Z"
      />
      <path
        d="M0-17V-43M-6-35L0-29L6-35"
        stroke="#608c77"
        strokeWidth="1.3"
        opacity=".5"
        fill="none"
      />
    </g>
  );
}
function Flower({ x, y, c = "#fff9dd", s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        d="M0 1V12M0 9Q-9 9-7 5Q-3 4 0 9"
        stroke="#759666"
        strokeWidth="1.6"
        fill="#7da380"
      />
      {[0, 72, 144, 216, 288].map((a) => (
        <circle key={a} cy="-3.5" r="3.1" transform={`rotate(${a})`} fill={c} />
      ))}
      <circle r="2.4" fill="#ecab56" />
    </g>
  );
}
function Cat() {
  return (
    <g
      stroke="#8d6b52"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M22 19C39 24 39 12 33 13Q25 12 30 17L21 14" fill="#dda56f" />
      <path
        d="M1 9L3 0L9 5Q13 4 16 5L22 1L23 11Q28 23 14 22Q-4 24 1 9Z"
        fill="#fff3d8"
      />
      <path d="M3 2L2 10L9 6ZM21 3L16 6L22 11Z" fill="#d99b6a" stroke="none" />
      <path d="M6 13L8 14M17 13L15 14M11 16L12 16" />
    </g>
  );
}
export function Vista() {
  return (
    <svg
      preserveAspectRatio="xMidYMax slice"
      viewBox="0 0 360 202"
      className="vista"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="morning" x2="0" y2="1">
          <stop stopColor="#c2dfdc" />
          <stop offset=".88" stopColor="#f9edd0" />
        </linearGradient>
      </defs>
      <path fill="url(#morning)" d="M0 0H360V202H0Z" />
      <circle cx="294" cy="45" r="26" fill="#fff0b9" />
      <Cloud x={37} y={45} s={1.2} />
      <Cloud x={257} y={61} s={1.4} />
      <Cloud x={94} y={72} s={0.65} />
      <path d="M0 105Q47 79 106 106T222 114T360 90V202H0" fill="#b5cda7" />
      <path d="M0 131Q55 95 154 131T360 110V202H0" fill="#d6dea8" />
      <Pine x={26} y={140} s={1.36} />
      <Pine x={51} y={140} s={0.96} dark />
      <Pine x={333} y={137} s={1.51} dark />
      <Pine x={309} y={141} s={0.85} />
      <g stroke="#b49371" strokeWidth="1.25" fill="#fff5d8">
        <path d="M-5 128L75 138V144L-5 134ZM282 136L365 125V131L282 142Z" />
        {[4, 25, 46, 67, 291, 312, 333, 354].map((x) => (
          <path key={x} d={`M${x} 157v-32l4-4 4 4v32Z`} />
        ))}
      </g>
      <path fill="#b9d298" d="M0 146Q70 131 154 147T360 134V202H0Z" />
      <ellipse cx="179" cy="174" rx="109" ry="16" fill="#f5deb1" />
      <ellipse cx="180" cy="177" rx="82" ry="9" fill="#e6c89f" />
      <path
        d="M0 168Q31 148 77 176T158 202H0M360 158Q336 152 304 172L241 202H360"
        fill="#97b687"
      />
      {[13, 37, 75, 103, 277, 320, 346].map((x, i) => (
        <Flower
          key={x}
          x={x}
          y={[154, 181, 163, 190, 183, 151, 176][i]}
          s={i % 2 ? 1.25 : 0.9}
          c={i % 3 ? "#fffce3" : "#f89d7b"}
        />
      ))}
      <g transform="translate(262 150) scale(1.02)">
        <Cat />
      </g>
      <path
        d="M-2 22Q88 49 146 0M220 0Q271 37 362 14"
        fill="none"
        stroke="#967d5e"
        strokeWidth="1.2"
      />
      {[
        [19, 27, 10],
        [45, 30, 3],
        [72, 28, -9],
        [98, 22, -19],
        [255, 15, 13],
        [282, 20, 3],
        [309, 20, -3],
        [336, 18, -7],
      ].map(([x, y, r], i) => (
        <path
          key={x}
          d={`M${x - 7} ${y}h14l-7 14Z`}
          transform={`rotate(${r} ${x} ${y})`}
          fill={["#df8869", "#ffecad", "#91b78f", "#efb392"][i % 4]}
          stroke="#967d5e"
          strokeWidth=".8"
        />
      ))}
    </svg>
  );
}
function House({ shop = 0, x = 0, y = 0, s = 1 }) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${s})`}
      stroke="#815e4e"
      strokeWidth="2.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse
        fill="#6f8848"
        opacity=".25"
        cx="98"
        cy="154"
        rx="95"
        ry="10"
        stroke="none"
      />
      <path d="M20 79H179V150Q140 160 20 151Z" fill="#fff1ce" />
      <path fill="var(--roof)" d="M139 50V15H159V63Z" />
      <path d="M135 15H163V23H135Z" fill="#ffedc3" />
      <path
        fill="var(--roof)"
        d="M4 78L38 20Q97 14 162 20L195 78Q192 86 188 86H10Q4 85 4 78Z"
      />
      <path
        d="M18 64H181M27 46H174M36 30H163"
        stroke="#fffce2"
        opacity=".35"
        strokeWidth="3"
      />
      <path d="M59 80L101 36L142 80Z" fill="#fff2d3" />
      <path d="M52 81L101 30L149 80" fill="none" strokeWidth="8" />
      <path
        d="M52 81L101 30L149 80"
        fill="none"
        stroke="var(--roof)"
        strokeWidth="4"
      />
      <circle cx="101" cy="62" r="10" fill="#ffd686" />
      <path d="M101 52V72M91 62H111" />
      <path
        fill="var(--door)"
        d="M80 155V118Q81 94 101 94Q121 94 121 118V155Z"
      />
      <path d="M88 115Q100 94 113 115Z" fill="#fee1a2" />
      <circle cx="112" cy="132" r="3" fill="#ffdda0" />
      {[33, 136].map((x) => (
        <g key={x} transform={`translate(${x} 101)`}>
          <rect width="31" height="33" rx="6" fill="#ffdb8b" />
          <path d="M15 0V33M0 16H31" />
          <path d="M-4 32H35L32 39H0Z" fill="var(--roof)" />
        </g>
      ))}
      {shop !== 0 && (
        <g>
          <path d="M16 71H184L192 90H8Z" fill="#fff7dd" />
          {[13, 40, 67, 94, 121, 148, 175].map((x, i) => (
            <path
              key={x}
              d={`M${x} 73h13l4 16q-8 14-21 0Z`}
              fill={i % 2 ? "#f1aa86" : "var(--door)"}
              stroke="none"
            />
          ))}
          <circle cx="101" cy="54" r="22" fill="#fff2d5" />
          <text x="101" y="65" fontSize="26" textAnchor="middle" stroke="none">
            {["", "☕", "🎀", "🪑"][shop]}
          </text>
        </g>
      )}
    </g>
  );
}
export function Landscape({ area }) {
  if (area === "inside")
    return (
      <svg viewBox="0 0 360 394" className="land" aria-hidden="true">
        <path d="M0 0H360V394H0Z" fill="var(--wall)" />
        {Array.from({ length: 16 }, (_, i) => (
          <path
            key={i}
            d={`M${i * 24} 0v196`}
            stroke="#fff7e4"
            strokeWidth="7"
            opacity=".5"
          />
        ))}
        <path fill="#ebc69e" d="M0 194H360V394H0Z" />
        {[201, 232, 270, 317, 369].map((y) => (
          <path key={y} d={`M0 ${y}H360`} stroke="#c29b77" strokeWidth="1.3" />
        ))}
        <g stroke="#906b52" strokeWidth="3" fill="#ffefd1">
          <rect x="112" y="35" width="136" height="124" rx="45" />
          <rect
            x="123"
            y="45"
            width="114"
            height="101"
            rx="38"
            fill="#cde9e7"
          />
          <Cloud x={144} y={74} />
          <path d="M180 45V146M123 100H237" />
          <path
            fill="var(--roof)"
            d="M107 33Q137 25 159 34Q160 87 124 96L148 158L103 166ZM252 33Q222 25 201 34Q201 87 236 96L212 158L257 166Z"
          />
          <ellipse cx="175" cy="289" rx="146" ry="65" fill="var(--door)" />
          <ellipse
            cx="175"
            cy="289"
            rx="136"
            ry="56"
            stroke="#fff1d8"
            strokeDasharray="4 5"
            fill="none"
          />
          <path d="M30 178H86V192H30ZM37 192V229H44V192M71 192V229H78V192" />
        </g>
        <g transform="translate(36 149) scale(1.25)">
          <Cat />
        </g>
      </svg>
    );
  return (
    <svg viewBox="0 0 360 394" className="land" aria-hidden="true">
      <path d="M0 0H360V394H0Z" fill="#cee5df" />
      <circle cx="283" cy="48" r="27" fill="#fff1ba" />
      <Cloud x={10} y={47} s={1.45} />
      <Cloud x={276} y={76} s={1.4} />
      <path fill="#a5c29a" d="M0 134Q76 55 185 140T360 94V394H0Z" />
      <path fill="#c6d99b" d="M0 174Q120 139 360 183V394H0Z" />
      <path
        fill="#f7dfa9"
        d="M157 174Q201 240 130 259T91 395H253Q203 340 234 292T206 174Z"
      />
      <Pine x={35} y={183} s={2.1} dark />
      <Pine x={338} y={199} s={2.55} />
      <Pine x={301} y={178} s={1.7} dark />
      {area === "street" ? (
        <>
          <House x={10} y={68} s={0.82} shop={1} />
          <House x={190} y={69} s={0.82} shop={2} />
          <House x={110} y={196} s={0.72} shop={3} />
        </>
      ) : (
        <House x={62} y={42} s={1.18} />
      )}
      {[13, 34, 66, 23, 78, 249, 324, 345, 291, 258, 320, 64, 307, 94].map(
        (x, i) => (
          <Flower
            key={x}
            x={x}
            y={227 + ((i * 53) % 160)}
            s={i % 2 ? 1.32 : 1}
            c={i % 3 ? "#fffce3" : "#ef9472"}
          />
        ),
      )}
    </svg>
  );
}

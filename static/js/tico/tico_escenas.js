      function getSceneSVG(scene) {
        const scenes = {
          monteverde: `
            <svg class="art-scene" viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="g-mv" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#284239"/>
                  <stop offset="100%" stop-color="#4A6B5D"/>
                </linearGradient>
              </defs>
              <rect width="600" height="320" fill="url(#g-mv)"/>
              <path d="M0 190 Q150 130 310 175 T600 150 L600 320 L0 320 Z" fill="#1F352E"/>
              <path d="M0 230 Q220 185 410 220 T600 195 L600 320 L0 320 Z" fill="#162721"/>
              <ellipse cx="300" cy="175" rx="280" ry="26" fill="#DCE5DF" opacity="0.18"/>
              <g transform="translate(210, 145)">
                <polygon points="90,5 10,65 170,65" fill="#5A3E2B"/>
                <rect x="26" y="65" width="128" height="72" rx="4" fill="#7D583E"/>
                <rect x="46" y="82" width="34" height="30" rx="3" fill="#F6D38A" opacity="0.9"/>
                <rect x="100" y="82" width="32" height="55" rx="3" fill="#3D291C"/>
                <path d="M132 137 L185 152 L175 158 L120 142 Z" fill="#C9B9A6"/>
              </g>
            </svg>`,
          dota: `
            <svg class="art-scene" viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="g-dt" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#3A2D25"/>
                  <stop offset="100%" stop-color="#6F4E37"/>
                </linearGradient>
              </defs>
              <rect width="600" height="320" fill="url(#g-dt)"/>
              <circle cx="470" cy="75" r="34" fill="#F2C879" opacity="0.35"/>
              <polygon points="0,245 170,110 350,245" fill="#28362E"/>
              <polygon points="240,250 430,95 600,250" fill="#1E2923"/>
              <rect y="235" width="600" height="85" fill="#18221D"/>
              <g transform="translate(185, 160)">
                <polygon points="115,0 10,62 220,62" fill="#463022"/>
                <rect x="30" y="62" width="170" height="68" rx="4" fill="#8A6245"/>
                <rect x="52" y="78" width="42" height="32" rx="3" fill="#F7D794"/>
                <rect x="136" y="78" width="42" height="32" rx="3" fill="#F7D794"/>
                <rect x="98" y="82" width="34" height="48" rx="2" fill="#362419"/>
              </g>
            </svg>`,
          caribe: `
            <svg class="art-scene" viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="g-cb" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#1E524D"/>
                  <stop offset="100%" stop-color="#3B7A6E"/>
                </linearGradient>
              </defs>
              <rect width="600" height="320" fill="url(#g-cb)"/>
              <rect y="185" width="600" height="55" fill="#2A6F68"/>
              <rect y="235" width="600" height="85" fill="#DFCBB0"/>
              <g transform="translate(200, 140)">
                <polygon points="100,8 12,64 188,64" fill="#6D4C36"/>
                <rect x="28" y="64" width="144" height="76" rx="4" fill="#B58E67"/>
                <rect x="50" y="82" width="38" height="34" rx="3" fill="#FCF3DC"/>
                <rect x="112" y="82" width="38" height="58" rx="3" fill="#4A3323"/>
              </g>
              <path d="M70 250 Q95 160 60 105" stroke="#264D36" stroke-width="7" fill="none"/>
              <path d="M60 105 Q25 95 10 120 M60 105 Q95 85 115 110 M60 105 Q45 70 75 60" stroke="#366B4B" stroke-width="5" fill="none"/>
            </svg>`,
          arenal: `
            <svg class="art-scene" viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="g-ar" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#22333B"/>
                  <stop offset="100%" stop-color="#4A6B62"/>
                </linearGradient>
              </defs>
              <rect width="600" height="320" fill="url(#g-ar)"/>
              <polygon points="140,245 315,65 345,65 520,245" fill="#2A3B36"/>
              <polygon points="315,65 345,65 358,85 302,85" fill="#C97A4B" opacity="0.55"/>
              <rect y="235" width="600" height="85" fill="#1E3329"/>
              <g transform="translate(175, 175)">
                <rect x="10" y="25" width="230" height="58" rx="5" fill="#EFE6D8"/>
                <polygon points="125,0 0,28 250,28" fill="#5E402C"/>
                <rect x="32" y="38" width="48" height="32" rx="3" fill="#3D5A4C"/>
                <rect x="102" y="38" width="46" height="45" rx="3" fill="#6F4E37"/>
                <rect x="170" y="38" width="48" height="32" rx="3" fill="#3D5A4C"/>
              </g>
            </svg>`,
          pacifico: `
            <svg class="art-scene" viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="g-pc" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#7B553A"/>
                  <stop offset="100%" stop-color="#C89B6E"/>
                </linearGradient>
              </defs>
              <rect width="600" height="320" fill="url(#g-pc)"/>
              <circle cx="445" cy="95" r="38" fill="#FCE5B4" opacity="0.65"/>
              <rect y="195" width="600" height="125" fill="#2A4D4A"/>
              <g transform="translate(185, 145)">
                <rect x="15" y="22" width="200" height="72" rx="6" fill="#FAF5EE"/>
                <rect x="8" y="14" width="214" height="12" rx="3" fill="#5A3E2B"/>
                <rect x="34" y="36" width="76" height="44" rx="3" fill="#3B6662" opacity="0.8"/>
                <rect x="130" y="36" width="64" height="58" rx="3" fill="#6F4E37"/>
              </g>
            </svg>`,
          cerro: `
            <svg class="art-scene" viewBox="0 0 600 320" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="g-cr" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#2B2623"/>
                  <stop offset="100%" stop-color="#52463E"/>
                </linearGradient>
              </defs>
              <rect width="600" height="320" fill="url(#g-cr)"/>
              <path d="M0 210 Q180 120 360 190 T600 140 L600 320 L0 320 Z" fill="#242B27"/>
              <rect y="235" width="600" height="85" fill="#1B211E"/>
              <g transform="translate(205, 155)">
                <rect x="128" y="10" width="16" height="45" fill="#4A3527"/>
                <polygon points="95,12 15,68 175,68" fill="#5C3F2B"/>
                <rect x="30" y="68" width="130" height="65" rx="4" fill="#7C583E"/>
                <rect x="52" y="84" width="34" height="28" rx="3" fill="#F4C978"/>
                <rect x="104" y="84" width="32" height="49" rx="3" fill="#362419"/>
              </g>
            </svg>`
        };
        return scenes[scene] || scenes.monteverde;
      }

      // Format Currency

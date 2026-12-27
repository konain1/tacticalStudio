# Tactical Mind Studio

Football match clip par drawing karke MP4 banane ka tool.

## Kaise kholein
1. `index.html` ko Chrome mein kholo (double-click, ya right-click > Open With > Google Chrome).
2. **Open clip** se apni match clip daalo.
3. Clip rok kar tool chuno aur draw karo. Phir **Export MP4**.

## Apni awaaz ke saath video
1. Pehle drawings bana lo.
2. **Record voice** dabao aur Chrome ko mic allow karo. Clip shuru se chalti hai.
3. Har pause par video rukta hai. Jitna bolna ho bolo, phir **Continue** (ya Space).
4. Clip khatam hone par **Make the video** dabao. MP4 Downloads folder mein save hoti hai.

Login, server ya install ki zaroorat nahi. Clip aapke computer par hi rehti hai.
Saari files ek hi folder mein rakho. Doosre computer par poora folder copy karo.

## Teen hisse
- **Video**: clip par drawing, tracking, zones, areas, voice, export.
- **Live**: match ka link kholo, wapas aao, Share screen dabao aur match wala tab chuno. Last 10/20/30 s se pichhla hissa drawing ke liye khulta hai.
- **Board and 3D**: tactics board. Add step dabao, players khisko, Play. View se 3D ya player ki aankh se dekho. Export MP4.
- **Session**: training plan. Print or PDF se kagaz ya PDF.

## Files
- `index.html` : page aur design
- `app.js` : editor (tools, pauses, playback, export)
- `draw.js` : har drawing kaise dikhti hai
- `maths.js` : player tracking, camera follow, pitch map
- `sources.js` : clip kholna aur sample clip
- `board.js` : tactics board aur session planner
- `live.js` : live match (screen share)
- `scene3d.js` : 3D match view
- `three.js` : 3D library (MIT)
- `mediabunny.js` : MP4 padhne aur likhne ki library (MPL 2.0)

Bana hai: sada HTML, CSS aur JavaScript (React nahi).

## Kaam ka record
- 27 Dec 2026: pehla version. Pauses, player rings aur links, spotlight, vision, move, text, arrow, shape, circle, blur, offside, zones, tracking, camera follow, MP4 export.
- 27 Dec 2026: naya design (graphite edit desk), chhoti screen par buttons katna band, awaaz record karke video mein mix.
- 27 Dec 2026: 18 numbered zones, named pitch areas (Areas tool), pitch map apne aap, lambi player tracking, styles sab drawings par, tactics board, 3D view, session planner.
- 27 Dec 2026: Map pitch mein teen tareeke: Easy (kheencho aur chhodo), Draw lines (line trace karo), 4 points.
- 27 Dec 2026: Live tab, screen share, live pitch par players.
- 27 Dec 2026: neeche daayin kona khaali rakha, taaki Netlify ka badge buttons ko na dhake.
- 28 Dec 2026: text ghumana, 3D aur khada text, 5 naye fonts, Space tool (do lines ke beech metre).
- 28 Dec 2026: Glow style (default): chamakti lines, halo rings, gol kone, Closed loop, Mark tool (marking line).

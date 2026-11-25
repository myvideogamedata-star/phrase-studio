import {arrangements} from './arrangements.mjs';
import {defaults} from './motion.mjs';
const groups=[
['Cinematic & futuristic',300,4,200,'Quint'],['Kinetic typography',180,5,120,'Expo'],['Luxury & editorial',350,1,250,'Cubic'],['Viral & high energy',150,0,0,'Spring'],['Minimal & podcast',200,9,150,'Cubic']
];
// Name | arrangement | supporting and focus faces | entrance, build, active | focus color
const rows=`Signal Red|1|Montserrat:500|Anton|9,0,0|ff334a
Ion Blue|19|Space Grotesk:500|Sora:800|11,0,4|52e5ff
Night Circuit|17|Inter:500|Archivo Black|13,0,0|439aff
Gold Reel|5|Manrope:500|Bebas Neue|7,0,0|efd189
Polar White|23|Outfit:500|Outfit:900|16,0,0|ffffff
Split Current|12|Sora:500|Anton|0,6,0|ff60db
Blue Shift|5|Oswald:500|Anton|4,0,0|639cff
Silver Halide|11|Montserrat:500|League Spartan:900|17,0,0|ccd5df
Violet Sector|24|Space Grotesk:500|Clash Display:700|19,0,0|bf92ff
Last Light|15|Plus Jakarta Sans:500|Sora:800|12,0,0|ffae78
Lime Voltage|5|Bebas Neue|Anton|0,2,2|ccff39
White Steps|2|Manrope:700|Archivo Black|0,1,1|ffffff
Monument|1|Poppins:500|Anton|0,8,16|ffdf37
Mint Ascent|28|Outfit:500|Outfit:900|6,0,15|74fabb
Furnace|21|Oswald:700|Anton|9,0,0|ff9439
Drop Weight|15|DM Sans:500|League Spartan:900|2,7,10|ffdb37
Loose Cannon|12|Inter:600|Bangers|0,3,16|ffa440
Redline|2|Poppins:500|Barlow Condensed:800|0,6,0|ff444f
Sky Hammer|23|Urbanist:500|Urbanist:900|0,5,1|53a5ff
Quickstrike|3|Montserrat:700|Archivo Black|0,9,1|d7ff40
Ivory Margin|2|General Sans:500|Playfair Display:700i|0,10,0|fff6df
Red Autograph|9|Anton|Allison|0,4,0|ffffff
Gilt Edge|13|Manrope:500|Bodoni Moda:700i|13,0,0|eace88
Rose Letter|4|DM Sans:500|Great Vibes|20,0,0|ffb8c7
Masthead|24|Cabinet Grotesk:500|Clash Display:700|9,0,12|e4ceb2
Sepia Verse|27|Plus Jakarta Sans:500|Fraunces:900i|8,0,1|b78968
Gold Flourish|30|Bebas Neue|Great Vibes|20,5,0|f4d385
Ink Note|4|DM Sans:500|Caveat:700|20,0,7|ff565d
Sunday Folio|13|Inter:500|Abril Fatface|18,0,12|f4e2c4
Velvet Hour|27|Outfit:500|Playfair Display:700i|11,0,0|ead6ae
Lemon Snap|29|Poppins:700|Poppins:900|1,0,2|ffda35
Greenlight|29|Manrope:700|Manrope:800|6,0,4|37ea84
Citrus Stamp|26|Poppins:600|Poppins:800|13,0,5|ff983e
Jellybean|22|DM Sans:500|DM Sans:700|14,0,6|34e48c
Headline Act|1|Plus Jakarta Sans:700|Anton|9,0,16|ffda30
Panel Riot|12|Outfit:700|Bangers|0,3,11|ff5056
Yellow Felt|25|Inter:500|Permanent Marker|4,0,8|ffdb50
Mint Corner|6|Oswald:700|Anton|0,5,1|5cffac
Tangerine Beat|23|Poppins:500|Poppins:800|0,8,16|ff993d
Paper Trail|18|Roboto Slab:500|Roboto Slab:800|6,0,11|d78764
Open Mic|29|Manrope:500|Manrope:800|13,0,3|43d995
Fine Line|15|Inter:500|Inter:700|7,0,3|ffe36c
Room Tone|29|Plus Jakarta Sans:500|Plus Jakarta Sans:800|1,0,1|ffffff
Clear Voice|29|Outfit:500|Outfit:700|11,0,9|a4f4cd
Second Take|15|DM Sans:500|DM Sans:700|8,0,12|ffffff
Follow Along|29|Manrope:600|Manrope:700|13,0,14|59ed95
Blue Cadence|11|Sora:500|Sora:800|5,0,3|82baff
Quiet Lilac|23|Urbanist:500|Urbanist:700|12,0,0|d3c5ff
Field Notes|1|Manrope:500|Oswald:700|9,0,0|f1e5cc
Closing Brief|23|Geist:500|Geist:700|13,0,2|ccd3db`.split('\n');
export const library=rows.map((row,i)=>{
 const [name,num,normal,focus,motion,hex]=row.split('|');
 const [category,duration,leave,out,ease]=groups[Math.floor(i/10)];
 const original=arrangements[Number(num)-1],color='#'+hex;
 const ratio=Math.min(original.ratio,[2.2,2.5,2.2,2,1.2][Math.floor(i/10)]);
 const art={...original,normal,focus,color,ratio,accent:normal,accentSize:1,tracking:0,spacing:1,position:.74,align:'Preset',stroke:0,shadow:0,background:'transparent'};
 const [enter,build,active]=motion.split(',').map(Number);
 const roles=Object.fromEntries(['support','focus','accent'].map(role=>[role,{...defaults(),enter,build,active:role==='focus'||[3,5,6,9,14].includes(active)?active:0,leave,duration,out,ease,level:enter===5?'Letter':'Word'}]));
 return {name,category,art,roles,normalColor:name==='Red Autograph'?'#ff393f':name==='Follow Along'?'#bcbfc2':name==='Split Current'?'#79eeff':'#ffffff',accentColor:name==='Signal Red'?'#78efff':color,tint:color,overall:100,focusSize:100,normalSize:100,focusAlpha:100,normalAlpha:100};
});

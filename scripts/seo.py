"""Generate static search pages. Set SITE_ORIGIN when moving the production domain."""
from pathlib import Path
from html import escape
import os, json, re
D=Path(__file__).resolve().parents[1]/'dist'
origin=os.getenv('SITE_ORIGIN','https://phrase-studio.myvideogamedata.chatgpt.site').rstrip('/')
rows="""free-caption-generator|Free Video Caption Generator Online|Generate free English captions and edit them before export. Your video stays in your browser.|Start with one take|Choose a video that contains speech. Transcription starts as soon as the file opens. Play back a sentence to check names and numbers before choosing a style.
ai-caption-generator|AI Caption Generator for Videos|Turn spoken English into an editable transcript with browser-based speech recognition.|Review what the model heard|Speech recognition can miss a name or an acronym. Select the word in the transcript, choose Edit text and correct it before rendering the video.
auto-captions|Add Automatic Captions to Videos|Create automatic captions on upload and follow the words alongside the video preview.|Follow the first pass|Let the browser finish processing the audio. Open Words and use the timed transcript to check where a phrase starts. Regenerate if the source audio needs another pass.
animated-captions|Free Animated Caption Generator|Animate captions with word entrances, timed reveals and adjustable emphasis.|Choose how a word arrives|Start with a soft slide for supporting words. Give the main word a slightly larger size and replay the phrase to see whether the movement matches the speaker.
dynamic-captions|Dynamic Video Caption Generator|Build captions that hold an important word in place as the rest of the phrase appears.|Give the phrase a focal point|In “one small change,” emphasize “change” to land on the outcome. Emphasize “one” to make the number the point. Use Words to try both readings.
subtitle-generator|Free Automatic Subtitle Generator|Create readable English subtitles and export a video with the text burned into the picture.|Make a readable subtitle track|Choose a clean inline style and consistent text size. Check the brightest scene for contrast. The exported captions travel with the video when you share it.
add-captions-to-video|Add Captions to Video Online Free|Upload a video, correct the transcript and download a captioned copy online.|Check your finished copy|Keep your source file. Export creates a separate captioned video. Play the download with sound off and check the first and last spoken sentences.
instagram-reels-captions|Free Instagram Reels Caption Generator|Style English captions for vertical Instagram Reels with adjustable size and placement.|Keep the face and captions visible|Use the portrait preview to position the caption below the speaker’s face. Leave space near the bottom and right edges, then check the result in the Reels composer.
youtube-shorts-captions|Free YouTube Shorts Caption Generator|Turn a spoken hook into timed captions for a vertical YouTube Short.|Review the opening hook|Play the first sentence with the sound muted. Emphasize the word that explains the promise of the Short and keep supporting words readable on a phone.
tiktok-captions|Free TikTok Video Caption Generator|Create animated text for TikTok videos and export captions with your footage.|Time the reveal|For a joke or reveal, check when the final word appears. Pick a word-by-word entrance so the caption lands with the voice. Check the placement in TikTok before posting.
podcast-captions|Automatic Podcast Video Captions|Caption interview clips and podcast videos with timed English text and editable speaker terminology.|Handle changes of speaker|Listen across each handoff and check names in the transcript. A consistent baseline makes quick exchanges easier to follow. Verify the wording wherever two voices overlap.
talking-head-captions|Talking Head Video Caption Generator|Give spoken-to-camera videos readable captions with emphasis on your main point.|Frame the speaker|Find a moment when the speaker gestures. Place the captions clear of their hands and mouth, then replay the strongest claim to check the emphasis.
educational-video-captions|Automatic Educational Video Captions|Add captions to lessons and tutorials while keeping diagrams, code and examples visible.|Protect the example on screen|Review numbers, product names and technical terms in Words. On screen recordings, position captions away from menu items and the cursor’s next destination.
long-video-captions|Free Caption Generator for Long Videos|Transcribe longer English videos in chunks and review the scrollable transcript before export.|Review in sections|ShortAgents has no configured duration cap. Processing time and storage depend on your device. Keep the tab open and check the beginning, middle and end before exporting.
caption-editor|Free Online Video Caption Editor|Edit caption wording, emphasis, colors, fonts and animation while watching your video.|Make a precise correction|Select a word in Words and edit its spelling. Switch to Customize to adjust its style. Preview the change at the original timestamp before exporting.""".splitlines()
pages={};groups={'Caption Tools':[],'Social Media':[],'Use Cases':[],'ShortAgents':[]}
for i,row in enumerate(rows):
    slug,title,desc,heading,body=row.split('|')
    category='Social Media' if 6<=i<=9 else 'Use Cases' if 10<=i<=13 else 'Caption Tools'
    groups[category].append((slug,title));pages[slug]=(title,desc,heading,body)
extra=[
('about','About ShortAgents','ShortAgents is a browser-based caption tool for creators who edit spoken English video.','From speech to styled video','Upload a clip, review its transcript and choose from 50 caption styles. You can adjust the emphasis on an individual word and export the finished video.'),
('blog','ShortAgents Blog','Practical editing notes for creators working with animated captions.','Editing note · Choose the word that carries the thought','Try reading “I said fifteen” twice. Emphasize “I” when the speaker matters and “fifteen” when the number matters. Play both versions with the audio muted to see which reading survives.'),
('contact','Contact ShortAgents','Report a problem or suggest a change to the ShortAgents caption editor.','Report an editor issue','Include your browser, video duration and the timestamp where the issue starts. Leave private footage and transcripts out of public reports.'),
('privacy','Privacy Policy','Learn where ShortAgents processes video and how to remove projects stored on your device.','Your videos and saved projects','The editor reads your selected video locally. It stores media, captions and editing progress in this browser. To remove all projects, clear site data for this domain in your browser settings. Export any videos you want to keep first. Loading the site and speech model contacts the hosting and model delivery services, which receive ordinary web request data.'),
('terms','Terms of Service','Usage information for the free ShortAgents browser-based caption editor.','Using the editor','Use footage you have permission to edit and share. Review generated captions before publishing. Speech recognition can make mistakes. Export and keep your own copies of important work. Browser storage, device memory and supported codecs affect processing and export.')]
for slug,title,desc,h,b in extra:
    pages[slug]=(title,desc,h,b);groups['ShortAgents'].append((slug,title))
def footer():
    nav=''.join('<section><h3>'+name+'</h3>'+''.join(f'<a href="/{slug}/">{escape(title)}</a>' for slug,title in items)+'</section>' for name,items in groups.items())
    return f'<footer class="saFooter"><div><a class="saBrand" href="/">SHORTAGENTS</a><p>Professional captions. Without the complexity.</p><p>Create animated video captions for free. Built for creators, podcasters and everyone who makes videos.</p></div><nav aria-label="Footer">{nav}</nav><small>© 2026 ShortAgents. All rights reserved.</small></footer>'
def metadata(path,title,desc,index=True):
    url=origin+path
    tags={'description':desc,'robots':'index, follow' if index else 'noindex, follow','author':'ShortAgents','publisher':'ShortAgents','theme-color':'#171a18','twitter:card':'summary_large_image','twitter:title':title,'twitter:description':desc,'twitter:image':origin+'/og-image.png'}
    graph={'type':'website','title':title,'description':desc,'url':url,'site_name':'ShortAgents','locale':'en_US','image':origin+'/og-image.png','image:alt':'ShortAgents animated video caption generator','image:width':'1200','image:height':'630'}
    html=f'<title>{escape(title)}</title><link rel="canonical" href="{url}">'+''.join(f'<meta name="{k}" content="{escape(v,quote=True)}">' for k,v in tags.items())+''.join(f'<meta property="og:{k}" content="{escape(v,quote=True)}">' for k,v in graph.items())
    for name,key in [('google-site-verification','GOOGLE_SITE_VERIFICATION'),('msvalidate.01','BING_SITE_VERIFICATION')]:
        if os.getenv(key):html+=f'<meta name="{name}" content="{escape(os.environ[key],quote=True)}">'
    return html+'<script defer src="/metrics.js"></script><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon.ico" sizes="32x32"><link rel="apple-touch-icon" href="/apple-touch-icon.png"><link rel="manifest" href="/manifest.webmanifest">'
def schema(data):
    return '<script type="application/ld+json">'+json.dumps({'@context':'https://schema.org','@graph':data})+'</script>'
home=D/'index.html';s=home.read_text()
s=re.sub(r'<title>.*?(?=<link rel="stylesheet")',lambda _:metadata('/','Free AI Video Caption Generator – ShortAgents','Add professional animated captions to videos for free. Automatically generate, customize and export captions with ShortAgents. No editing experience or usage limits.'),s,count=1,flags=re.S)
s=re.sub(r'<footer class="saFooter">.*?</footer>','',s,flags=re.S)
s=re.sub(r'<script type="application/ld\+json">.*?</script>','',s,flags=re.S)
if 'href="/seo.css"' not in s:s=s.replace('</head>','<link rel="stylesheet" href="/seo.css"></head>')
data=[{'@type':'Organization','name':'ShortAgents','url':origin,'logo':origin+'/icon-512.png'},{'@type':'WebSite','name':'ShortAgents','alternateName':'ShortAgents – Free AI Video Caption Generator','url':origin},{'@type':'SoftwareApplication','name':'ShortAgents','applicationCategory':'MultimediaApplication','operatingSystem':'Web browser','url':origin+'/caption-editor/','offers':{'@type':'Offer','price':'0','priceCurrency':'USD'}}]
home.write_text(s.replace('</head>',schema(data)+'</head>').replace('</main>','</main>'+footer()))
def writepage(slug,title,desc,body,index=True):
    path='/'+slug+'/';data=[{'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'ShortAgents','item':origin+'/'},{'@type':'ListItem','position':2,'name':title,'item':origin+path}]}]
    html='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+metadata(path,title+' – ShortAgents',desc,index)+'<link rel="stylesheet" href="/seo.css">'+schema(data)+'</head><body class="guide"><header><a class="saBrand" href="/">SHORTAGENTS</a></header><main><h1>'+title+'</h1><p>'+desc+'</p>'+body+'</main>'+footer()+'</body></html>'
    dest=D/slug;dest.mkdir(exist_ok=True);(dest/'index.html').write_text(html);return html
for slug,(title,desc,h,b) in pages.items():
    action='<a class="saCTA" href="/editor.html?home">Caption your video ↗</a>'
    if slug=='contact':action='<a class="saCTA" href="https://github.com/myvideogamedata-star/phrase-studio/issues">Open the project issue tracker ↗</a>'
    writepage(slug,title,desc,action+'<section><h2>'+h+'</h2><p>'+b+'</p></section>')
(D/'404.html').write_text(writepage('404','Page not found','This address does not point to a ShortAgents page.','<a href="/">Return to ShortAgents</a>',False))
(D/'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: '+origin+'/sitemap.xml\n')
(D/'sitemap.xml').write_text('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+origin+path+'</loc></url>' for path in ['/',*('/'+s+'/' for s in pages)])+'</urlset>')

measurement=os.getenv('GA4_MEASUREMENT_ID','')
if measurement and not re.fullmatch(r'G-[A-Z0-9]+',measurement):
    raise ValueError('Invalid GA4 measurement ID')
(D/'metrics-config.json').write_text(json.dumps({'measurementId':measurement}))

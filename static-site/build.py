#!/usr/bin/env python3
"""Builds the Ace site from one set of content.
   python3 build.py  ->  dist/ (deploy this)  and  preview/ (single-page preview)"""
import json, pathlib, shutil, re
R = pathlib.Path(__file__).parent; SRC = R/'src'
BASE = 'https://www.aceinnovationnexus.com'
MODE = 'site'; DEPTH = 0
PATHS = dict(home='', services='services', work='our-work', bbfresh='our-work/bbfresh-seafood-experience', upgrade='our-work/upgrade-conference',
  internship='our-work/find-me-an-internship', acedemycase='our-work/acedemy', about='about', clients='associated-brands', acedemy='acedemy',
  partnerships='partnerships', club='1-percent-club', contact='contact', privacy='privacy')

def L(s):
    p, _, a = s.partition('#')
    if MODE == 'preview': return '#' + (a or p)
    return ('../'*DEPTH + (PATHS[p] + '/' if PATHS[p] else '') or './') + ('#'+a if a else '')
def A(f): return ('' if MODE == 'preview' else '../'*DEPTH) + f
def img(n, alt, w, h, cls='', eager=False):
    return f'<img src="{A("img/"+n+".webp")}" alt="{alt}" width="{w}" height="{h}"{f" class={cls}" if cls else ""}{"" if eager else " loading=lazy"} decoding="async">'
MK = '<svg viewBox="15 32 366 326" aria-hidden="true"><use href="#mk"/></svg>'
ARR = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
wa = lambda t: 'https://wa.me/2348133915634?text=' + __import__('urllib.parse').parse.quote(t)
ticks = lambda xs: '<ul class="ticks">' + ''.join(f'<li>{x}</li>' for x in xs) + '</ul>'

SVC = [
 ('ads','Marketing and paid ads','Facebook, Instagram, Google and WhatsApp campaigns planned around your sales goals.','You have something people want, but new customers arrive by luck. We plan the campaign around the sale you need, run it, and show you each month what it brought in.',['Campaign plan tied to a sales goal','Facebook, Instagram, Google and WhatsApp ads','Ad creative and copy made by our own team','A clear report every month']),
 ('brand','Branding and design','Logos, identity, packaging and campaign creative people recognise and trust.','If your sign, your Instagram and your packaging look like three different businesses, customers hesitate. We give you one look and the rules to keep it.',['Logo and brand identity','Packaging and print','Campaign creative','Brand guidelines your team can follow']),
 ('content','Content, photo and video','Product shoots, reels and social content produced by our in-house team.','People decide with their eyes. We photograph and film your real place, people and product, then turn each shoot into weeks of content.',['Product and location photography','Short-form video and reels','Event coverage before, during and after','Social content planned and posted']),
 ('web','Websites and mobile apps','Fast, mobile-first sites and apps that work well on Nigerian networks.','Most of your customers will meet you on a phone, often on a weak connection. We design and build for that first.',['Business websites and landing pages','Mobile apps and web dashboards','UI and UX design','White-label builds for other agencies']),
 ('seo','Search engine optimisation','Technical, on-page and local SEO, so customers in Ibadan, Lagos and beyond find you.','When someone searches for what you sell in your city, you should be there. We fix the site, the pages and your local listing so that you are.',['Technical fixes and site speed','Page titles, content and structure','Google Business Profile and local search','Tracking tied to enquiries']),
 ('training','Training for teams','Practical digital skills for students, professionals and staff.','Some businesses want the skill in-house. We train your people on live briefs, taught by practitioners. Individuals can learn free through ACEDEMY.',['Marketing, design, photo, video and web','Taught by working professionals','Hands-on projects','Programmes for schools and organisations'])]

CASES = dict(
 bbfresh=dict(c='c-bb', kind='Event marketing', name='BBFresh Seafood Experience', t='Taking a seafood festival from 30 varieties to 50',
   s='The first edition drew about 500 guests. BBFresh wanted the second to be bigger, and full of people who came for more than the food.',
   facts=[('500','guests at the first edition'),('30+','seafood varieties shown the first time'),('50','varieties as the headline of 2.0')],
   why=['The maiden edition had worked: more than 30 varieties of seafood and about 500 guests. The job was to build on that and make 2.0 an event about seafood, culture, healthy living, business and community.'],
   did=['We built the campaign around one easy idea, The Big 50, and ran it through the brand identity, product photography, video and social media.','Promotional content set the expectation, event creatives explained the experience, and steady audience engagement kept people talking up to the day.'],
   scope=['Brand identity redesign','Product photography','Video production','Social media campaigns'], im=('bbfresh-poster','BBFresh Seafood Experience 2.0 campaign artwork',1195,536)),
 upgrade=dict(c='c-up', kind='Media partnership', name='Upgrade Conference', t='Making one conference last longer than one day',
   s='EmpowerEdge Initiative needed people to hear about Upgrade Conference 2.0 beforehand, and keep talking about it afterwards.',
   facts=[('2.0','the edition we covered'),('1,000+','expected attendees'),('3','phases: before, during and after')],
   why=['The conference needed visibility before the doors opened, live coverage while it ran, and a conversation that carried on once everyone went home.'],
   did=['Before the event, publicity and promotional content built awareness and anticipation.','On the day, our team covered the conference in real time.','Afterwards, highlights and recap stories extended its reach beyond the room.'],
   scope=['Pre-event publicity','Live event coverage','Highlights and recap content'], im=('case-upgrade','EmpowerEdge Initiative logo',300,325)),
 internship=dict(c='c-fm', kind='Product build', name='Find Me An Internship', t='A way past “no experience, no job”',
   s='A platform that matches African students with organisations ready to give them a real internship.',
   facts=[('500+','students placed'),('85%','employment rate'),('120+','partner organisations')],
   why=['Talent is everywhere; opportunity is not. Students cannot get experience without a job, or a job without experience.'],
   did=['Discover: students find internships that fit their course and career goals.','Verify: candidates and organisations are both vetted, so the experience is safer for everyone.','Connect: one application process takes a student from opportunity to placement.'],
   scope=['Mobile app development','Web dashboard','UI and UX design','SEO and content marketing'], im=('case-fmai','Find Me An Internship logo',397,185), link=('https://findmeaninternship.com/','Visit findmeaninternship.com')),
 acedemycase=dict(c='c-ac', kind='Learning programme', name='ACEDEMY', t='A free digital skills school people actually finish',
   s='We built our own training programme, and marketed it the way we market our clients.',
   facts=[('100+','students enrolled'),('55%','enrolment growth'),('80.6%','completion rate')],
   why=['Many young people want digital and creative skills but have no access to practical, structured training.'],
   did=['We designed a course where every lesson leads to an assignment, and learners work in teams on briefs that look like real ones.','Facebook and Instagram ads, WhatsApp and content brought learners in. Community support helped them stay to the end.'],
   scope=['Facebook and Instagram ads','WhatsApp marketing','Content creation','Web design'], im=('case-acedemy','ACEDEMY logo',267,297), link=('acedemy','See the programme')))

ORG = [('coxwell','Coxwell Specialist Hospital','Healthcare','Ibadan','instagram.com/coxwellspecialisthospital'),('ich','Ibadan Central Hospital','Healthcare','Old-Ife Road, Ibadan','instagram.com/ibadancentralhospital'),('tolu','Tolu Medical Centre','Healthcare','Nigeria','instagram.com/tolumedicalcentre'),('','Siloan Medical Center','Healthcare','Ibadan','instagram.com/siloanmedcenter'),
 ('academy-suites','Academy Suites','Hospitality','Old-Ife Road, Ibadan','instagram.com/academysuitesoldiferoad'),('academy-suites','Academy Suites','Hospitality','Abeokuta','instagram.com/academysuitesabeokuta3'),('ephoenix','Ever Phoenix Hotels','Hospitality','Ilorin','instagram.com/ephoenixhotel.ng'),
 ('bellagio','Bellagio Cafe and Lounge','Food','Nigeria','instagram.com/bellagio_ng'),('bbfresh','BBFresh Seafood','Food','Nigeria','instagram.com/bbfreshkitchenette'),('bbexperience','BBFresh Seafood Experience','Food','Nigeria','instagram.com/bbfreshseafoodexperience'),
 ('hundredten','100/10 Academy','Education','Nigeria','instagram.com/thehundredtenacademy'),('tia','The Impact Accountant','Education','United Kingdom','instagram.com/theofficialimpactaccountant'),('','Creative Thinkers International Academy','Education','Nigeria','instagram.com/creativethinkers_academy'),
 ('bamt','BAM-T Dance Studio','Creative','Ibadan','instagram.com/bamtdance_ibadan'),('','Event Signatures','Creative','Nigeria','instagram.com/eventsignature1972'),('wwwm','Women Winning With Money','Creative','Nigeria','instagram.com/women_winning_with_money')]
WALL = ['coxwell','academy-suites','bbexperience','ich','bamt','tia','bellagio','tolu','ephoenix','hundredten','wwwm','bbfresh']
NAMES = {o[0]: o[1] for o in ORG}
TEAM = [('peace','Ikeoluwa Peace Abiodun','Founder and Chief Operating Officer','Runs operations and makes sure every project is delivered. Trained in business administration, IT and cinematography.'),
 ('ayomide','Ale Ayomide','Co-founder and Chief Marketing Officer','Leads marketing and growth: Google Ads, social campaigns, SEO and analytics.'),
 ('evangel','Evangel Afolabi','Co-founder and Chief Product Officer','Turns a business problem into a product people can use, from strategy to interface.'),
 ('marvelous','Marvelous Adegbiji','Co-founder and Chief Technology Officer','Builds the websites, apps and systems, and keeps them fast and secure.')]
FAQ = [('What will it cost?','It depends on what you need, so we scope first. After a free consultation you get a written plan covering what we will do, how long it will take and what to expect, before you commit to anything.'),
 ('Do you only work in Ibadan?','No. We are headquartered in Jericho, Ibadan, and work with businesses across Nigeria, the rest of Africa, Europe and North America, in person or online.'),
 ('How will I know it is working?','You get clear reports tied to leads, sales and revenue. If something is not performing we tell you, along with the plan to fix it.'),
 ('Can I hire you for just one thing?','Yes. Some clients come for one shoot or one website. Others hand us everything so that strategy, creative, media and technology sit with one team.'),
 ('Do you build for other agencies?','Yes, we build websites and apps under your brand for your clients. The partnerships page explains how.')]

def phero(h, lead, crumb=''):
    return f'<section class="phero"><div class="in">{crumb}<h1>{h}</h1><p class="lead">{lead}</p></div>{MK}</section>'
def end(h='Tell us what you are trying to grow.', p='The first conversation is free, in person or online.', b=None):
    b = b or f'<a class="btn" href="{L("contact")}">Start your brief</a><a class="btn alt" href="{wa("Hello Ace, I would like to talk about growing my business.")}">WhatsApp 0813 391 5634</a>'
    return f'<section class="band end"><div class="in"><h2>{h}</h2><p class="lead" style="color:inherit">{p}</p><div class="row">{b}</div></div>{MK}</section>'
def casecard(k, wide=False):
    c = CASES[k]; n = c['facts'][0] if k != 'upgrade' else c['facts'][1]
    return f'<a class="case {c["c"]}{" wide" if wide else ""}" href="{L(k)}"><div class="pic">{img(*c["im"])}</div><div class="tx"><span>{c["name"]}</span><h3>{c["t"]}</h3><p class="n"><b>{n[0]}</b>{n[1]}</p></div></a>'
cases = lambda: '<div class="cases">' + casecard('bbfresh', True) + ''.join(casecard(k) for k in ('internship','acedemycase','upgrade')) + '</div>'
faq = lambda: '<div class="faq">' + ''.join(f'<details{" open" if i==0 else ""}><summary>{q}</summary><p>{a}</p></details>' for i,(q,a) in enumerate(FAQ)) + '</div>'

def home(): return f'''
<section class="hero"><div class="in"><div><h1>Good businesses shouldn’t be hard to find.</h1><p class="lead">Ace is the Ibadan team behind your marketing, content, photography, video, website and app. We help people find you, trust you and buy from you.</p>
<div class="row"><a class="btn" href="{L('home#findability')}">Check how findable you are</a><a class="btn alt" href="{L('work')}">See our work</a></div></div>
<div class="stage" role="img" aria-label="The Ace mark as a solid turning ribbon"><div class="mark"><div class="spin">{MK}</div></div></div></div></section>
<section class="wall" aria-label="Some of the organisations we work with">{''.join(img('l-'+n, NAMES[n], 285, 285, eager=True) for n in WALL)}</section>
<section class="band sky" id="findability"><div class="in"><h2>What do people see when they look you up?</h2><p class="lead">Tick what is true today and watch your listing fill in. Whatever stays empty is where customers are slipping past.</p>
<div class="check" id="check"><ul id="q"></ul><div class="serp"><label class="query"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg><input id="biz" aria-label="Your business name" placeholder="Type your business name" maxlength="60" autocomplete="organization"></label>
<div class="list" id="listing"></div><div class="verdict"><p class="big" id="score" aria-live="polite"></p><p class="soft" style="margin-top:10px">Fix these first</p><ul class="fix" id="fix"></ul><a class="btn" id="sendcheck" href="{wa('Hello Ace, how findable is my business?')}">Send my result on WhatsApp</a></div></div></div></div></section>
<section class="band"><div class="in"><h2>One team for all of it</h2><p class="lead">Strategy, creative, media production and technology sit together, so nothing gets lost between agencies.</p>
<div class="svc">{''.join(f'<a href="{L("services#"+k)}"><h3>{t}</h3><p class="soft">{s}</p>{ARR}</a>' for k,t,s,*_ in SVC)}</div></div></section>
<section class="band blue"><div class="in two"><div class="stat"><b><span class="naira" role="img" aria-label="naira">N</span>3bn+</b><p class="lead">in revenue our clients have generated with our help</p></div><div class="stat"><b>98%</b><p class="lead">of our clients stay with us</p></div></div></section>
<section class="band"><div class="in"><h2>Work we can show you</h2>{cases()}</div></section>
<section class="band sky"><div class="in"><h2>How a project runs</h2><div class="proc"><svg viewBox="0 0 1240 150" preserveAspectRatio="none" aria-hidden="true"><path d="M20 110C90 110 100 34 165 34S255 116 330 116 420 34 490 34 580 116 655 116 745 34 810 34 900 116 975 116 1070 34 1220 34" fill="none" stroke="currentColor" stroke-width="34" stroke-linecap="round"/></svg>
<ol><li><h3>Discovery</h3><p>We sit down with you to understand the business, your goals and what is not working right now.</p></li><li><h3>Planning</h3><p>You get a clear plan: what we will do, how long it will take and what results to expect.</p></li><li><h3>Execution</h3><p>We run the ads, make the content, shoot the photos and video, and build the site or app.</p></li><li><h3>Results</h3><p>We track everything and report plainly, so you see what is working and what comes next.</p></li></ol></div></div></section>
<section class="band"><div class="in"><h2>The people you will deal with</h2><div class="team">{''.join(f'<div>{img(k,n,560,560)}<h3>{n}</h3><p class="soft">{r}</p></div>' for k,n,r,_ in TEAM)}</div></div></section>
<section class="band sky"><div class="in two" style="align-items:start"><h2>Before you ask</h2>{faq()}</div></section>{end()}'''

def services(): return phero('What we do, and when you need it','Hire us for one of these or all six. Either way you deal with one team.') + '<section class="band"><div class="in">' + ''.join(f'<article class="deep" id="{k}"><div><h2>{t}</h2></div><div><p style="font-size:20px;margin-bottom:22px">{d}</p>{ticks(x)}</div></article>' for k,t,s,d,x in SVC) + '</div></section>' + end('Not sure which one you need?','Tell us what is not working and we will tell you where to start.')
def work(): return phero('Work, and what came of it','Campaigns, events and products we have planned, made and launched.') + f'<section class="band"><div class="in">{cases()}</div></section>' + end('Your project could be next.')
def casepage(k):
    c = CASES[k]; nxt = list(CASES)[(list(CASES).index(k)+1) % 4]; lk = ''
    if 'link' in c:
        h = c['link'][0]; lk = f'<div class="row"><a class="btn" href="{h if h.startswith("http") else L(h)}">{c["link"][1]}</a></div>'
    return f'''<section class="chero {c['c']}"><div class="in"><div><a class="crumb" href="{L('work')}">All work</a><h1 style="font-size:clamp(36px,4.6vw,60px)">{c['t']}</h1><p class="lead">{c['s']}</p></div>{img(*c['im'],cls='poster' if k=='bbfresh' else '',eager=True)}</div></section>
<section class="band blue"><div class="in facts">{''.join(f'<div><b>{a}</b><span>{b}</span></div>' for a,b in c['facts'])}</div></section>
<section class="band"><div class="in"><div class="prose"><h2>The problem</h2><div>{''.join(f'<p>{x}</p>' for x in c['why'])}</div></div><div class="prose"><h2>What we did</h2><div>{''.join(f'<p>{x}</p>' for x in c['did'])}</div></div><div class="prose"><h2>What we delivered</h2><div>{ticks(c['scope'])}{lk}</div></div></div></section>
<section class="band sky"><div class="in"><p class="soft">Next project</p><h2 style="margin-top:8px"><a href="{L(nxt)}">{CASES[nxt]['t']}</a></h2></div></section>''' + end()
def about(): return phero('We kept meeting great businesses nobody could find.','So we built a team to fix that.') + f'''
<section class="band"><div class="in prose"><h2>Why Ace exists</h2><div><p>We started because we kept seeing the same problem: businesses with excellent products and services, invisible to the people who needed them most.</p><p>We brought together growth strategists, brand designers, developers, photographers and content creators. Today we work with businesses across Nigeria, the rest of Africa, Europe and North America from our headquarters in Jericho, Ibadan.</p></div></div></section>
<section class="band sky"><div class="in"><h2>Who runs it</h2><div class="team">{''.join(f'<div>{img(k,n,560,560)}<h3>{n}</h3><p class="soft">{r}</p><p>{b}</p></div>' for k,n,r,b in TEAM)}</div></div></section>
<section class="band"><div class="in"><h2>Three rules we keep</h2><div class="three"><div><h3>Results that matter</h3><p class="soft">More customers, more sales, more visibility. If it does not help the business grow, we do not do it.</p></div><div><h3>Straight talk</h3><p class="soft">If your ads are not performing or your website needs work, you will hear it from us, with a plan to fix it.</p></div><div><h3>Built to last</h3><p class="soft">We build websites, brands and campaigns that keep working long after the project is done.</p></div></div></div></section>''' + end('Want to meet us?')
def clients():
    secs = ['All']+list(dict.fromkeys(o[2] for o in ORG))
    return phero('Organisations we work with','Hospitals, hotels, schools, food brands and creative businesses, in Ibadan and well beyond it.') + '<section class="band"><div class="in"><div class="chips" id="sectors">' + ''.join(f'<button type="button" data-s="{s}" aria-pressed="{str(s=="All").lower()}">{s} {len(ORG) if s=="All" else sum(o[2]==s for o in ORG)}</button>' for s in secs) + '</div><div class="orgs">' + ''.join(f'<a class="org" data-s="{s}" href="https://www.{u}/">{img("l-"+k,"",285,285) if k else f"<i aria-hidden=true>{n[0]}</i>"}<span><b>{n}</b><small>{p}</small></span></a>' for k,n,s,p,u in ORG) + '</div></div></section>' + end('Room for one more.','Tell us about your organisation.')
FORM = 'https://docs.google.com/forms/d/e/1FAIpQLSdjdkSw7tPn6kz7WtXj2whf4KjvDveCHMqfn5VYv-WZZjlMzw/viewform'
def acedemy(): return phero('Learn a digital skill. Pay nothing.','ACEDEMY is our free training programme. If you are accepted, tuition is zero, with no hidden charges.') + f'''
<section class="band"><div class="in"><h2>What you can learn</h2><div class="three">{''.join(f'<div><h3>{t}</h3><p class="soft">{d}</p></div>' for t,d in [('Web design','Interface basics, responsive layouts and pages that load fast.'),('Graphic design','Composition, colour, type and social media design.'),('Content writing','Articles, captions and copy that turn visitors into customers.'),('Content creation','Video scripts, reels and stories for social platforms.'),('Branding','Logos, palettes and guidelines that hold together.'),('Building a portfolio','Package your team projects into work you can show an employer.')])}</div></div></section>
<section class="band blue"><div class="in two"><div><h2>Six weeks, in teams, on real briefs</h2><p class="lead">You learn from people who do the work every day, get your work reviewed directly, and finish with something to show.</p></div><div class="facts" style="grid-template-columns:repeat(2,minmax(0,1fr))"><div><b>100+</b><span>students enrolled</span></div><div><b>80.6%</b><span>completion rate</span></div></div></div></section>
<section class="band"><div class="in two" style="align-items:start"><div><h2>Is it for you?</h2><p class="lead">Complete beginner, already creating, or ready to make it a career: all three are welcome.</p></div><div class="faq"><details open><summary>When is the next cohort?</summary><p>ACEDEMY 2.0 began on 14 September 2026 and was planned for six weeks. Register your interest and you will be among the first to hear when the next one opens.</p></details><details><summary>Can I join late?</summary><p>No. Learners work in fixed project teams, so once a cohort starts we do not add people.</p></details><details><summary>Do I need experience?</summary><p>No. We start from the basics.</p></details></div></div></section>''' + end('Be first in line for the next cohort.','Leave your details and we will reach out when admissions open.',f'<a class="btn" href="{FORM}">Register your interest</a><a class="btn alt" href="{wa("Hello Ace, I would like to join the next ACEDEMY cohort.")}">Ask on WhatsApp</a>')
def partnerships():
    P=[('Businesses that want a plan','For companies and consultancies that need expert guidance on marketing and growth, working alongside your own team.',['One-to-one strategy sessions with senior people','A marketing and branding plan made for you','A dedicated project manager','Monthly progress reports']),('Agencies that need builders','For agencies, tech companies and SaaS platforms that need a reliable team behind their own clients.',['White-label websites and apps','Reliable turnaround and clear communication','Shared project tools','Referrals: we send clients your way too']),('Schools and organisations that teach','For schools, training centres and NGOs that want practical digital skills taught by practitioners.',['Hands-on programmes in marketing, design, photo, video and web','Internship and placement support for top graduates','Sponsorship for hackathons and workshops','Access to our network'])]
    return phero('Three ways to partner with us','Bring us your strategy, your clients or your students.') + '<section class="band"><div class="in">' + ''.join(f'<article class="deep"><div><h2 style="font-size:38px">{t}</h2></div><div><p style="margin-bottom:20px">{d}</p>{ticks(x)}</div></article>' for t,d,x in P) + '</div></section>' + end('Have a partnership in mind?','Tell us about your organisation and when you would like to start.',f'<a class="btn" href="{wa("Hello Ace, I would like to discuss a partnership. My organisation is ")}">Start on WhatsApp</a><a class="btn alt" href="mailto:aceinnovationnexus@gmail.com?subject=Partnership">Email us</a>')
def club():
    b=f'<a class="btn" href="{wa("Hello Ace, I would like to join The 1% Club")}">Join on WhatsApp</a>'
    return phero('The 1% Club','A community for discipline, financial knowledge and building wealth slowly. No quick profits, no hype.') + '<section class="band"><div class="in"><h2>What we talk about</h2><div class="three"><div><h3>Managing money</h3><p class="soft">Budgeting, saving and keeping personal and business money in order.</p></div><div><h3>Investing basics</h3><p class="soft">How investing works, how to understand a business and how wealth builds over time.</p></div><div><h3>Being intentional</h3><p class="soft">The habits and mindset behind good money decisions.</p></div></div><p class="soft" style="margin-top:44px;font-size:16px">The club shares general education, not personal financial advice.</p></div></section>' + end('Think like an investor.','Sessions and conversation happen on WhatsApp.',b)
def contact():
    opt=lambda n,t,xs,ck: ''.join(f'<label><input type="{t}" id="{n}{i}" name="{n}" value="{x}"{" checked" if x in ck else ""}><span>{x}</span></label>' for i,x in enumerate(xs))
    return phero('Tell us what you need','Fill in what you can. We turn it into a message you can send on WhatsApp or by email.') + f'''
<section class="band"><div class="in brief"><form class="f" id="brief"><fieldset><legend>What do you need help with?</legend><div class="pick">{opt('need','checkbox',[s[1] for s in SVC],['Marketing and paid ads'])}</div></fieldset>
<fieldset><legend>What matters most?</legend><div class="pick">{opt('goal','radio',['More customers','A stronger brand','A launch or event','A new website or app','Training my team'],['More customers'])}</div></fieldset>
<fieldset><legend>When do you want to start?</legend><div class="pick">{opt('when','radio',['As soon as possible','In 1 to 3 months','I am flexible'],['I am flexible'])}</div></fieldset>
<div class="two" style="gap:20px"><label><span class="lb">Your name</span><input id="name" name="name" autocomplete="name"></label><label><span class="lb">Your business</span><input id="bizname" name="biz" autocomplete="organization"></label></div>
<label><span class="lb">Website or Instagram</span><input id="site" name="site"></label><label><span class="lb">Anything else?</span><textarea id="more" name="more"></textarea></label></form>
<div class="note"><h3>Your message</h3><pre id="msg"></pre><a class="btn" id="wa" href="{wa('Hello Ace,')}">Send on WhatsApp</a><a class="btn alt" id="mail" href="mailto:aceinnovationnexus@gmail.com">Send by email</a><button class="btn alt" id="copy" type="button">Copy message</button></div></div></section>
<section class="band sky"><div class="in three" style="margin-top:0"><div><h3>Phone and WhatsApp</h3><p><a href="tel:+2348133915634">+234 813 391 5634</a></p></div><div><h3>Email</h3><p style="overflow-wrap:anywhere"><a href="mailto:aceinnovationnexus@gmail.com">aceinnovationnexus@gmail.com</a></p></div><div><h3>Headquarters</h3><p>Jericho, Ibadan, Oyo State, Nigeria</p></div></div></section>'''
def privacy(): return phero('Privacy','What this website does with your information, in plain words.') + '''<section class="band"><div class="in"><div class="prose"><h2>On this website</h2><div><p>We do not use advertising or analytics cookies here. The findability check and the project brief run in your browser, and your answers stay on your own device until you choose to send them.</p></div></div><div class="prose"><h2>When you contact us</h2><div><p>If you send a message by WhatsApp or email, we receive what you wrote and your contact details, and use them to reply and discuss your project. WhatsApp and your email provider handle the message under their own policies. The ACEDEMY interest form is a Google Form.</p></div></div><div class="prose"><h2>Your choices</h2><div><p>Ask us to show, correct or delete what we hold about you at <a href="mailto:aceinnovationnexus@gmail.com" style="overflow-wrap:anywhere">aceinnovationnexus@gmail.com</a>.</p></div></div></div></section>'''

PAGES = {  # key: (render, title, description, nav item)
 'home':(home,'Ace Innovation Nexus | Digital Marketing Agency in Ibadan, Nigeria','Marketing, branding, content, photography, video, websites and apps from one team in Ibadan. Check how findable your business is in one minute.',''),
 'services':(services,'Services: Ads, Branding, Video, Websites, SEO | Ace','What Ace Innovation Nexus does: paid ads, branding, photo and video, websites and apps, SEO and team training for businesses in Nigeria and beyond.','services'),
 'work':(work,'Our Work and Case Studies | Ace Innovation Nexus','Case studies from Ace Innovation Nexus: BBFresh Seafood Experience, Find Me An Internship, ACEDEMY and Upgrade Conference.','work'),
 **{k:((lambda k=k: casepage(k)), f"{c['name']} Case Study | Ace Innovation Nexus", c['s'],'work') for k,c in CASES.items()},
 'about':(about,'About Us | Ace Innovation Nexus, Ibadan','Meet the four founders of Ace Innovation Nexus, a digital marketing, media and tech agency headquartered in Jericho, Ibadan.','about'),
 'clients':(clients,'Clients and Associated Brands | Ace Innovation Nexus','The hospitals, hotels, schools, food and creative brands that work with Ace Innovation Nexus in Ibadan and beyond.','clients'),
 'acedemy':(acedemy,'ACEDEMY | Free Digital Skills Training in Nigeria','Free, practical training in web design, graphic design, writing, content creation and branding. Register for the next ACEDEMY cohort.','acedemy'),
 'partnerships':(partnerships,'Partnerships | Work With Ace Innovation Nexus','Partner with Ace on strategy, white-label websites and apps, or digital skills training for schools and organisations.',''),
 'club':(club,'The 1% Club by Ace | Financial Knowledge Community','A WhatsApp community for discipline, financial knowledge and long-term wealth building.',''),
 'contact':(contact,'Start a Project | Contact Ace Innovation Nexus','Build a short project brief and send it to Ace Innovation Nexus by WhatsApp or email. Based in Jericho, Ibadan.','contact'),
 'privacy':(privacy,'Privacy | Ace Innovation Nexus','How the Ace Innovation Nexus website handles your information.','')}

def head_nav(cur=''):
    it=[('services','Services'),('work','Work'),('clients','Clients'),('about','About'),('acedemy','ACEDEMY')]
    cu=lambda k:' aria-current="page"' if k==cur else ''
    mark=re.search(r'd="([^"]+)"',(SRC/'mark.svg').read_text()).group(1)
    return f'''<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="mk" viewBox="15 32 366 326"></symbol><defs><path id="mkp" d="{mark}"/></defs></svg>'''.replace('<symbol id="mk" viewBox="15 32 366 326"></symbol><defs>','<defs>').replace('id="mkp"','id="mk" fill="currentColor" fill-rule="evenodd"') + f'''
<a class="skip" href="#content">Skip to content</a><header class="top"><div class="in"><a class="logo" href="{L('home')}">{MK}Ace Innovation Nexus</a><button class="menu" type="button" aria-expanded="false" aria-controls="nav">Menu</button><nav class="nav" id="nav" aria-label="Main">{''.join(f'<a href="{L(k)}"{cu(k)}>{t}</a>' for k,t in it)}<a class="btn" href="{L('contact')}"{cu('contact')}>Start a project</a></nav></div></header>'''
def foot():
    li=lambda xs:''.join(f'<div><a href="{h}">{t}</a></div>' for h,t in xs)
    return f'''<footer><div class="in"><div><a class="logo" href="{L('home')}">{MK}Ace Innovation Nexus</a><p style="margin-top:12px">Marketing, media and technology from Jericho, Ibadan, for businesses that deserve to be found.</p></div>
<div><h3>Explore</h3>{li([(L('services'),'Services'),(L('work'),'Our work'),(L('clients'),'Clients'),(L('about'),'About us')])}</div><div><h3>Community</h3>{li([(L('acedemy'),'ACEDEMY'),(L('club'),'The 1% Club'),(L('partnerships'),'Partnerships')])}</div>
<div><h3>Reach us</h3>{li([('tel:+2348133915634','+234 813 391 5634'),('mailto:aceinnovationnexus@gmail.com','aceinnovationnexus@gmail.com'),('https://www.instagram.com/aceinnovationnexusofficial','Instagram'),('https://x.com/aceinnovation01','X'),('https://linktr.ee/aceinnovationnexus','Linktree')])}</div>
<p class="base">© 2026 Ace Innovation Nexus Ltd. <a href="{L('privacy')}" style="margin-left:14px;padding:0">Privacy</a></p></div></footer>'''
def ld(k):
    org={'@type':'ProfessionalService','@id':BASE+'/#org','name':'Ace Innovation Nexus','url':BASE+'/','logo':BASE+'/img/icon.svg','image':BASE+'/og.jpg','telephone':'+2348133915634','email':'aceinnovationnexus@gmail.com','address':{'@type':'PostalAddress','streetAddress':'Jericho','addressLocality':'Ibadan','addressRegion':'Oyo State','addressCountry':'NG'},'areaServed':['Nigeria','Africa','Europe','North America'],'sameAs':['https://www.instagram.com/aceinnovationnexusofficial','https://x.com/aceinnovation01','https://linktr.ee/aceinnovationnexus'],'founder':[{'@type':'Person','name':n,'jobTitle':r} for _,n,r,_ in TEAM]}
    g=[org]
    if k=='home': g.append({'@type':'FAQPage','mainEntity':[{'@type':'Question','name':q,'acceptedAnswer':{'@type':'Answer','text':a}} for q,a in FAQ]})
    if k=='services': g+= [{'@type':'Service','name':t,'description':s,'provider':{'@id':BASE+'/#org'}} for _,t,s,*_ in SVC]
    if k!='home': g.append({'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':1,'name':'Home','item':BASE+'/'},{'@type':'ListItem','position':2,'name':PAGES[k][1].split(' | ')[0],'item':f'{BASE}/{PATHS[k]}/'}]})
    return json.dumps({'@context':'https://schema.org','@graph':g},ensure_ascii=False).replace('</','<\\/')

def site():
    global MODE,DEPTH; MODE='site'; D=R/'dist'; shutil.rmtree(D,ignore_errors=True); D.mkdir()
    for f in ('img','fonts'): shutil.copytree(SRC/f,D/f)
    for f in ('site.css','site.js','og.jpg'):
        if (SRC/f).exists(): shutil.copy(SRC/f,D/f)
    (D/'img/icon.svg').write_text((SRC/'mark.svg').read_text())
    def page(k,body,title,desc,nav,url,extra=''):
        u=BASE+'/'+(url+'/' if url else '')
        return f'''<!DOCTYPE html>
<html lang="en-NG"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{title}</title><meta name="description" content="{desc}">{extra or f'<link rel="canonical" href="{u}">'}
<meta property="og:type" content="website"><meta property="og:title" content="{title}"><meta property="og:description" content="{desc}"><meta property="og:url" content="{u}"><meta property="og:image" content="{BASE}/og.jpg"><meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#004aad">
<link rel="icon" href="{A('img/icon.svg')}" type="image/svg+xml"><link rel="preload" href="{A('fonts/gabarito.woff2')}" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="{A('site.css')}">{f'<script type="application/ld+json">{ld(k)}</script>' if k else ''}</head>
<body>{head_nav(nav)}<main id="content">{body}</main>{foot()}<script src="{A('site.js')}" defer></script></body></html>'''
    for k,(fn,t,d,nav) in PAGES.items():
        p=PATHS[k]; DEPTH=len([x for x in p.split('/') if x]); o=D/p; o.mkdir(parents=True,exist_ok=True)
        (o/'index.html').write_text(page(k,fn(),t,d,nav,p))
    DEPTH=0
    nf=page('',phero('This page is hard to find.','It has moved or never existed. Unlike your business, we can live with that.')+end('Try one of these instead.','',f'<a class="btn" href="{L("home")}">Go to the home page</a><a class="btn alt" href="{L("work")}">See our work</a>'),'Page not found | Ace Innovation Nexus','This page could not be found.','','','<meta name="robots" content="noindex"><base href="/">')
    (D/'404.html').write_text(nf)
    (D/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+''.join(f'<url><loc>{BASE}/{p+"/" if p else ""}</loc></url>\n' for p in PATHS.values())+'</urlset>\n')
    (D/'robots.txt').write_text(f'User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n')
def preview():
    global MODE; MODE='preview'; D=R/'preview'; shutil.rmtree(D,ignore_errors=True); D.mkdir()
    for f in ('img','fonts'): shutil.copytree(SRC/f,D/f)
    m=''.join(f'<main id="{k}" data-nav="{nav or k}"{"" if k=="home" else " hidden"}>{fn()}</main>\n' for k,(fn,_,_,nav) in PAGES.items())
    css=(SRC/'site.css').read_text(); js=(SRC/'site.js').read_text()
    (D/'index.html').write_text(f'''<!DOCTYPE html>
<html lang="en-NG"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ace Innovation Nexus</title><meta name="claude:search" content="A full redesigned website for Ace Innovation Nexus, a digital marketing, media and tech agency in Ibadan. Visitors browse services, case studies, clients and team, tick a findability check that fills in a mock search listing, and compose a project brief. Bold blue with a turning 3D ribbon logo. Also: agency website, homepage redesign."><style>
{css}</style></head>
<body data-preview>{head_nav().replace('href="#content"','href="#home"')}{m}{foot()}<script>{js}</script></body></html>''')
site(); preview()
print('pages',len(PAGES),'dist KB',sum(f.stat().st_size for f in (R/'dist').rglob('*') if f.is_file())//1024)

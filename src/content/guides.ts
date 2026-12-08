// Learn articles written for the Collective. They ship with the app so Learn has
// something in every topic from day one. Each is also ready to publish in the
// Simmons Journal: `npm run export:guides` writes WordPress-ready HTML to
// docs/learn-articles/. Once a post with the same slug is live in the Journal's
// Watches category, the app shows the Journal's version instead of this one.
//
// Bodies are a small Markdown subset: "## " and "### " headings, blank-line
// paragraphs, "- " and "1. " lists, "> " quotes, **bold**, *italic* and [links](https://...).

export type Guide = {
  slug: string;
  title: string;
  topic: 'Movements' | 'Complications' | 'Care' | 'Buying pre-owned';
  excerpt: string;
  date: string;
  body: string;
};

export const guides: Guide[] = [
  {
    slug: 'what-chronometer-means',
    title: 'What “Chronometer” Really Means',
    topic: 'Movements',
    excerpt: 'COSC, Superlative Chronometer, the Grand Seiko Standard: what the accuracy certificates test, and what to expect on your wrist.',
    date: '2026-12-08',
    body: `
Look at the dial or the paperwork of a Breitling, a Rolex or a Norqain and you'll find the word *chronometer*. It isn't marketing language. It means the movement passed a set of independent accuracy tests, and knowing what those tests involve helps you judge how your own watch is doing.

## The Swiss standard: COSC

The Contrôle Officiel Suisse des Chronomètres, or COSC, has tested Swiss movements since 1973. Each movement is tested on its own, before it goes into its case, for about 15 days. It's checked in five positions and at three temperatures, and it has to average between **4 seconds slow and 6 seconds fast per day** to earn its certificate.

Only a small share of Swiss watches are submitted, because every movement is tested individually and that costs time and money. Breitling has every one of its watches certified, which says a lot about how seriously a brand born in the cockpit takes timing.

## Beyond COSC

Some makers test further, after the movement is cased, because that's how you actually wear it.

- **Rolex Superlative Chronometer:** every finished watch is tested in-house after casing to within **2 seconds either way per day**, along with its water resistance and self-winding.
- **METAS Master Chronometer:** a Swiss federal standard that tests the finished watch to between 0 and +5 seconds a day, and checks that it keeps time after exposure to strong magnets.
- **The Grand Seiko Standard:** Grand Seiko tests its mechanical movements for 17 days, in six positions and at three temperatures, to between **3 seconds slow and 5 seconds fast per day**: a stricter window than COSC, run by Grand Seiko itself.

## What to expect on your wrist

A certificate is measured in a lab. On the wrist, your watch lives a different life: warm all day, cool on the nightstand, moving with you or sitting still. So a certified watch might run a second or two outside its rating in real life and still be perfectly healthy.

A few things affect daily accuracy more than people expect:

- **How you wear it.** Active days and quiet days wind the mainspring differently, and a fuller mainspring tends to keep steadier time.
- **How you rest it at night.** Most watches run a little differently dial up than crown down. Try each for a few nights and you can use the difference to nudge your watch back toward perfect.
- **Magnetism.** Phones, laptop cases, speakers and bag clasps can magnetize a balance spring. If your watch suddenly gains a minute or more a day, magnetism is the likely cause, and it's a quick fix.

## When to have it checked

If your watch drifts noticeably more than it used to, or the rate changes from week to week, bring it by Simmons. We can measure how it's running in a few minutes, and tell you whether it needs a demagnetizing, an adjustment or a service.

Keep a note of what you find in your vault's service log. A watch's history is part of its value, and it makes the next conversation with a watchmaker much easier.
`,
  },
  {
    slug: 'watch-complications-explained',
    title: 'Watch Complications, Explained',
    topic: 'Complications',
    excerpt: 'Date, GMT, chronograph, moon phase and more: what each complication does, how to use it, and which ones fit the way you live.',
    date: '2026-12-08',
    body: `
In watchmaking, a *complication* is anything a watch does beyond telling the hours, minutes and seconds. The word sounds intimidating, but most complications are practical tools: a date for signing checks, a second time zone for calling family, a stopwatch for timing the drive to Sun Valley.

Here's what the common ones do, and how to get the most from them.

## Date and day-date

The most common complication of all. A disc under the dial turns once a day, usually around midnight. A *day-date* adds the day of the week, and some watches show the date on a hand instead of a window, like Oris's pointer date, which sweeps around the edge of the dial.

**How to use it:** most watches have a quick-set date on the crown's first position. Many movements are still engaging the date change between about 9 pm and 3 am, so set the time outside those hours first, then adjust the date. If in doubt, ask us before forcing it.

## GMT and dual time

A GMT watch adds a fourth hand that goes around the dial once every 24 hours, pointing to a 24-hour scale on the bezel or dial. Set it to home time, and you can read a second time zone at a glance. Turn a rotating 24-hour bezel and you can track a third.

There are two kinds, and the difference matters when you travel:

- **"Flyer" GMTs** (the Rolex GMT-Master II, for example) let you jump the main hour hand forward or back an hour at a time while the watch keeps running. Land in New York, click the hour hand, done.
- **"Caller" GMTs** let you set the 24-hour hand independently instead. They're ideal for keeping track of a second time zone from home, like a child at college or a business partner overseas.

Both are genuinely useful. The question is whether you're the one traveling.

## Chronograph

A chronograph is a stopwatch built into the watch. The pusher at 2 o'clock starts and stops the central seconds hand. The pusher at 4 resets it to zero. Small sub-dials count the elapsed minutes and sometimes hours. It's the heart of watches like the Breitling Navitimer and the TAG Heuer Carrera.

Many chronographs have a *tachymeter* scale around the bezel or dial edge. Start the chronograph as you pass one mile marker and stop it at the next: the seconds hand points to your average speed in miles per hour.

A *flyback* chronograph lets you reset and restart the timer with a single push of the 4 o'clock pusher, originally so pilots could time a sequence of legs without fumbling.

**Good habits:** stop the chronograph before resetting it, and don't press pushers underwater unless the watch is rated for it.

## Moon phase

A small window shows the moon as it waxes and wanes through its 29.5-day cycle. It's more poetic than practical, but on a clear night over the Owyhees, it's a lovely thing to check against the sky. Simple moon phases need correcting by a day every few years; precision versions can go a lifetime.

## Calendars

- An **annual calendar** knows which months have 30 and 31 days, so it only needs correcting once a year, at the end of February.
- A **perpetual calendar** also knows about February and leap years, and won't need correcting until the year 2100, which skips its leap day.

## Power reserve indicator

A small hand or arc that shows how much energy is left in the mainspring, like a fuel gauge. It's especially handy on a manual-wind watch, or an automatic you rotate with others.

## The grand complications

At the top of the craft sit a few complications that are more about artistry than daily use: the **minute repeater**, which chimes the time on tiny gongs; the **tourbillon**, a rotating cage that carries the escapement to even out the effect of gravity; and the **split-seconds chronograph**, which can time two events at once. These are rare, and worth seeing in person if you ever have the chance.

## Choosing your first complication

Think about your week. If you travel or work across time zones, a GMT earns its keep every day. If you love cars, flying or sports, a chronograph is endlessly satisfying. If you want one watch for everything, a clean date is hard to beat.

Come by Simmons and try a few on. Complications are much easier to understand with your hand on the crown.
`,
  },
  {
    slug: 'how-often-to-service-a-watch',
    title: 'How Often Should You Service Your Watch?',
    topic: 'Care',
    excerpt: 'Service intervals for mechanical and quartz watches, the signs it’s time, and what actually happens on a watchmaker’s bench.',
    date: '2026-12-08',
    body: `
A fine mechanical watch has hundreds of parts moving every second of every day, many of them riding on oils measured in fractions of a drop. Over years, those oils thicken and dry, gaskets harden, and tiny amounts of wear add up. A service resets all of that, and it's the single best thing you can do for a watch you plan to keep for decades.

## How often?

There's no single answer, and the best guide is the brand's own recommendation in your warranty booklet. As a rule of thumb:

- **Modern mechanical watches:** most brands recommend a full service every 5 to 10 years. Rolex, for example, suggests about every 10 years for its current movements. Older and vintage pieces usually want attention sooner.
- **Quartz watches:** a battery every 2 to 5 years, with a check of the gaskets and water resistance each time. A full movement service is needed far less often.
- **Spring Drive and other hybrids:** follow the maker's schedule; they need specialist service.

How you wear the watch matters too. A dive watch that sees salt water every summer, or a watch that's worn daily on a job site, deserves more frequent checks than one worn to dinner on Fridays.

## Signs it's time, whatever the calendar says

- It's gaining or losing noticeably more than it used to.
- The power reserve is shorter: a watch that used to run two days off the wrist now stops overnight.
- The crown feels gritty or rough when you wind it, or the date doesn't change cleanly.
- The chronograph hand doesn't return exactly to zero.
- **Fog or moisture under the crystal.** This one is urgent. Moisture causes rust inside the movement quickly, so bring the watch in right away rather than waiting.
- A quartz watch's seconds hand jumps in 2- or 4-second steps. Many quartz movements do this to warn you the battery is nearly flat.

## What happens during a service

A full service is meticulous work. A watchmaker will typically:

1. Test the watch as it arrived, so they know how it was running.
2. Take the movement apart completely, inspect each part and replace anything worn.
3. Clean every part, then reassemble the movement with fresh, carefully placed oils.
4. Regulate it in several positions so it runs as accurately as it was designed to.
5. Replace the gaskets, reassemble the case and pressure-test its water resistance.
6. Test the finished watch again over several days.

Brand service centers and certified watchmakers use the maker's own parts and specifications, which protects both the watch and its value.

## A note on polishing

Many services include refinishing the case and bracelet. Light refinishing can make a worn watch look new. But every polish removes a little metal, and sharp case edges are part of what collectors value, especially on vintage and sought-after modern pieces. If you'd rather keep the honest wear on your watch, say so when you drop it off. It's your call.

## Keep the paperwork

Service records add real value when you sell or trade a watch, and they help the next watchmaker know what's been done. Add each service to your vault's service log, and file the receipt in your drawers, so it's all in one place.

Not sure where your watch is in its service life? Bring it to Simmons and we'll take a look and help you work out what it needs.
`,
  },
  {
    slug: 'watch-water-resistance-explained',
    title: 'Water Resistance, Decoded',
    topic: 'Care',
    excerpt: 'What 30m, 100m and 300m ratings really mean, why hot tubs are harder on a watch than the lake, and how to keep the seals healthy.',
    date: '2026-12-08',
    body: `
A watch rated to 100 meters can't necessarily go 100 meters underwater, and a watch rated to 30 meters shouldn't go swimming at all. Water resistance ratings are one of the most misunderstood numbers on a watch, so here's what they mean in real life, from the Boise River to the Snake.

## What the rating measures

A water resistance rating describes the pressure a watch withstood in a lab test, standing still, at room temperature, when it was new. Real life is different: diving in, swimming strokes and a jet of water all create brief pressure spikes, and warm water makes metal and seals expand.

So treat the number as a category, not a depth.

## What each rating is good for

- **30 m (3 bar):** splashes, rain and hand-washing. Not for swimming.
- **50 m (5 bar):** brief swimming in calm water. Not for diving in or water sports.
- **100 m (10 bar):** swimming, snorkeling and a day on the lake.
- **200 m (20 bar) and above:** recreational scuba diving, water-skiing and everything above.
- **"Diver's" watches:** a watch marked *Diver's* has been tested to a stricter international standard (ISO 6425), including resistance to salt water, shock and condensation, with a unidirectional bezel for timing a dive.

## Habits that protect your watch

- **Screw the crown down.** Many sport watches have a screw-down crown. It's only water resistant when it's screwed fully in. After setting the time, push it in and turn it until it's snug, but don't force it.
- **Leave the pushers alone underwater.** Don't operate the crown or chronograph pushers in the water unless your watch is specifically designed for it.
- **Skip the hot tub and sauna.** Heat and sudden temperature changes are harder on gaskets than depth. Steam can also find its way into a case that's perfectly fine in a cold lake.
- **Rinse after salt water and chlorine.** A rinse in fresh, lukewarm water keeps salt and chemicals from drying out the seals and building up in the bezel.
- **Mind your leather strap.** Even on a 300 m watch, water ruins leather. Change to rubber, a NATO strap or the bracelet for the summer.

## Seals don't last forever

Water resistance depends on rubber gaskets around the crown, the case back and the crystal. They dry out and harden with age, whether or not the watch ever gets wet. That's why:

- It's worth having a water resistance check about once a year if you swim with your watch.
- Any time a case is opened, for a battery or a strap, the gaskets should be checked and the watch pressure-tested.
- A watch's rating only holds if it's been tested since its last service or battery change.

## If water gets in

If you see fog or droplets under the crystal, don't wait for it to clear. Moisture causes rust inside a movement quickly. Keep the crown pushed in and bring the watch to Simmons as soon as you can.

Planning a summer of lake days? Bring your watch in before the season. We'll check it's ready for the water, and note the result in your service log.
`,
  },
  {
    slug: 'living-with-an-automatic-watch',
    title: 'Living With an Automatic: Winding, Setting and Watch Winders',
    topic: 'Care',
    excerpt: 'How to hand-wind, set the date safely, read a power reserve, and decide whether your collection needs a watch winder.',
    date: '2026-12-08',
    body: `
An automatic watch winds itself as you wear it: a weighted rotor spins with each movement of your wrist and tightens the mainspring. Wear it every day and it will happily run forever. But most collectors rotate between watches, and that raises a few everyday questions.

## How long will it run off the wrist?

That's the *power reserve*, and it varies by movement. Many classic automatics run about 38 to 42 hours once fully wound. Newer movements often run around 70 hours, enough to sit through a weekend. Some, like Oris's Calibre 400, run for five days.

A watch also has to be wound *fully* to reach its reserve. A short day at a desk may not get it there, which is why a watch can stop sooner than you'd expect.

## Winding by hand

Most automatics can also be wound through the crown, which is the best way to start a watch that's stopped.

1. **Unscrew the crown** if it's a screw-down crown, until it pops out to its first position.
2. **Turn it clockwise**, gently, about 30 to 40 times. On most automatics you can't overwind: a slipping clutch lets the mainspring slip once it's full, so you won't feel a hard stop.
3. **Set the time and date**, then push the crown back in and screw it down snugly.

On a manual-wind watch, which has no rotor, wind until you feel resistance, then stop. Don't force it past that point.

## Setting the time and date safely

Many movements change the date gradually over several hours around midnight. Setting the date while those wheels are engaged, roughly between 9 pm and 3 am, can stress or damage the mechanism on some watches. The safe routine:

1. Pull the crown to time-setting and move the hands to about 6 o'clock.
2. Set the date to the day *before* today.
3. Move the hands forward past midnight until the date clicks over, then on to the correct time, minding a.m. and p.m.

Set the time forward rather than backward where you can, especially with the date involved.

## Do you need a watch winder?

A watch winder is a small motor that gently turns a watch through the day, keeping it wound and ready to wear. It's a lovely piece of furniture for a collection, and it's the idea behind the winders in your app's vault.

A winder makes most sense when:

- you have a watch with a complicated calendar, like a moon phase or perpetual calendar, that's tedious to reset;
- you rotate several automatics and want to grab any of them and go;
- you simply enjoy seeing your watches turning.

If you set it up, check the turns per day (TPD) and direction your watch's maker recommends: often somewhere between 650 and 950 turns per day, in both directions. More isn't better: the watch can't overwind, but the extra running adds wear.

There's no harm in letting a simple time-and-date watch stop between wears, either. Just give it a hand wind before you put it on.

## A few more good habits

- **Wind it gently and in the right place.** Take the watch off your wrist to wind it, so you're not pulling sideways on the crown.
- **Keep it away from magnets.** Speakers, phones, laptop lids and magnetic bag clasps can magnetize a movement and make it run fast.
- **Store it dial up or in a winder,** away from direct sun and drawers full of keys.

Have a question about a particular movement? Ask us at Simmons. We're always happy to talk winding.
`,
  },
  {
    slug: 'buying-a-pre-owned-luxury-watch',
    title: 'Buying a Pre-Owned Luxury Watch: A Collector’s Checklist',
    topic: 'Buying pre-owned',
    excerpt: 'What to check before you buy: paperwork, condition, originality, service history, and who stands behind the sale.',
    date: '2026-12-08',
    body: `
A pre-owned watch can be the best way into a reference that's hard to find new, a discontinued model you love, or a watch with a story already behind it. It also asks more of you as a buyer. Here's the checklist our team runs through, so you can shop with the same confidence.

## 1. The seller

Start here, because everything else depends on it. A reputable seller will tell you exactly what they know about a watch, put it in writing, and stand behind it after you leave.

Ask what's included with the sale: is there a warranty, and for how long? Has the watch been inspected or serviced, and by whom? Can it be returned if something isn't right? Clear answers are a good sign. Vague ones aren't.

## 2. The paperwork

A **full set** (box, papers and accessories) isn't required to enjoy a watch, but papers help confirm its identity and add to its value when you sell. Check:

- **The warranty card or certificate:** does it show the same model reference and serial number as the watch?
- **The date of sale:** it tells you the watch's age and whether any of the maker's warranty remains.
- **Service records and receipts:** a documented history is worth a lot.

Missing papers are common and not a deal-breaker, but a watch without them should be priced accordingly.

## 3. Originality

On a modern watch, original parts protect value. On a vintage one, they can define it.

- **Dial, hands and bezel:** are they original to the watch, or service replacements? Replacements aren't bad, but they should be disclosed and priced in.
- **Bracelet:** is it the correct bracelet for the reference?
- **Aftermarket changes:** added diamonds, custom dials and coatings usually lower a watch's value with collectors, however beautiful they are.

## 4. Condition

Hold the watch and take your time.

- **Case:** look along the edges and bevels. Sharp lines mean the case is close to how it left the factory. Soft, rounded edges suggest heavy polishing.
- **Crystal:** look for chips at the edge and scratches across the face.
- **Bezel:** a rotating bezel should click crisply and line up with the markers.
- **Bracelet:** hold it horizontally by the clasp. A bracelet that sags a lot has stretched with wear.
- **Crown and pushers:** they should feel smooth, and a screw-down crown should screw down cleanly.

## 5. How it runs

Ask to see how the watch is running on a timing machine. A healthy mechanical watch should be running within a reasonable margin of its specification, with good amplitude (a measure of the balance wheel's swing). Ask too how recently it was serviced: a recent service by a qualified watchmaker can save you the cost in the next few years.

## 6. The price

Compare like with like. A watch with full papers, recent service and unpolished case will rightly cost more than the same reference without them. If a price seems far below the market for a sought-after watch, ask why.

## After you buy

Add your new watch to your vault with photos and its serial number, and file the papers, receipt and any service records in the drawers. If you ever want to sell, trade or insure it, everything will be in one place.

Interested in one of our pre-owned pieces? Ask us anything about it: its papers, condition and service history. And if you've found a watch elsewhere and want a second opinion, we're happy to help.
`,
  },
  {
    slug: 'box-and-papers-why-the-full-set-matters',
    title: 'Box and Papers: Why the Full Set Matters',
    topic: 'Buying pre-owned',
    excerpt: 'What counts as a “full set”, why it affects value, and how to keep your watch’s paperwork safe for the day you need it.',
    date: '2026-12-08',
    body: `
In the watch world, you'll hear the phrase *full set* constantly. It sounds like a box-ticking exercise, but the paperwork that comes with a fine watch can make a real difference to what it's worth, how easily it's serviced and how simply it's insured.

## What's in a full set?

It varies by brand and era, but usually means:

- **The warranty card or certificate**, showing the model reference, serial number and date of sale. This is the most important piece.
- **The presentation box**, often an inner box and an outer sleeve or carton.
- **Booklets and manuals**, and on some watches a separate chronometer certificate.
- **Hang tags**, the small tags attached to a new watch showing its reference and serial.
- **Extra bracelet links**, removed when the bracelet was sized.
- **The original receipt.**

## Why it matters

- **Proof of identity.** Matching serial numbers on the watch and its papers help confirm a watch is what it claims to be, and where it came from.
- **Value.** For many modern sports watches, a full set can add meaningfully to resale or trade-in value. For vintage pieces, original papers are rare enough to be prized.
- **Warranty and service.** The dated card is how a brand confirms your warranty, and service centers use it to look up your watch.
- **Insurance.** Insurers will ask for proof of what you own and what it's worth. Papers, receipts and an appraisal make a claim far simpler.

## Keeping it all safe

A few habits we suggest to everyone who buys a watch from us:

1. **Keep the papers apart from the watch.** If a watch is lost or stolen, you don't want its papers gone with it. Store them at home, in a safe or a file, not in your travel case.
2. **Keep the extra links.** Wrists change, and the right link can be hard to find years later. Tape them into a small envelope labeled with the watch's reference.
3. **Keep the box,** even if it lives in a closet. Boxes are bulky, but they're part of the set.
4. **Photograph everything.** A clear photo of the warranty card and receipt is a lifesaver if the originals are ever lost.

## Your vault's drawers

That last step is exactly what the drawers in your vault are for. Snap a photo of each warranty card, receipt, service record and certificate and file it with the watch. Your documents stay private to you, and they're there when you need them, whether that's for a valuation, a trade-in or an insurance claim.

Lost a card or never had one? Don't worry. Many watches are bought and loved without papers. Bring it to Simmons and we can help you document what you have.
`,
  },
];

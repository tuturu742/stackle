# Stackle

A calm, offline toy for a young child on an iPad. Pick fruit and vegetables, stack them
with animals and hats, and place them on a puddle or in a bin. A farm that loops round, from
a cornfield to a sunflower field, with a barn and stable, a picnic with a grill that bakes
pies, a farmhouse, a hen house, a pond with a duck, a swing, a windmill, a hat machine, a
tractor and rain clouds. The app opens on a row of seasons: swipe to choose one, tap to
go in. Summer is the farm and winter is a snowy town with a sleigh of gifts, stalls, ice columns
to colour with candles, a snow plough and a snow cannon for snowmen, sled hills and an ice rink.
Spring is a park at the edge of a little town, with flower gardens, a frog pond, a playground,
a fountain, an ice-cream cart, a music box, a beehive, butterflies, a nest where eggs hatch, a greenhouse, a
bridge over a stream, a kite and a rainbow after rain; autumn is deep in the woods, with an oak and
a squirrel, leaf piles, a tent and a campfire for marshmallows by a gramophone, a log cabin, pumpkins to carve, a
cider press and toadstools that play notes. There are no
scores, timers, text or fail states.

Play: https://tuturu742.github.io/stackle/

## Smoothies and juice

In Summer, roll the smoothie cart from the pear tree to any fruit tree by dragging
its handle, base or wheels. Stack fruit, vegetables, eggs or picnic treats on the
rim. Matching pieces swirl in the jug and smoothies come out in clear takeaway
cups. In Autumn, place apples
or pears on the wooden juice press between the two trees.

Both machines start automatically. A stack goes through one ingredient at a time,
bottom first. Each ingredient makes a drink that joins the pile on the right. Pick up
a drink to stack it elsewhere or feed an animal. Moving the cart takes the food
along and leaves the finished drinks where they are.

## Develop

```sh
npm install
npm run dev      # also served on your LAN, so you can open it on the iPad
npm run build    # typecheck and build to dist/
```

Run the browser regression tests locally with Node 22 or later. They start temporary
servers on loopback and use a separate Chromium profile.

```sh
npx playwright install chromium  # once after npm install
npm test
```

Pull requests run the typecheck and browser tests. Pushing to `main` deploys to GitHub Pages.

## Install on the iPad

Open the address in Safari, tap Share, then Add to Home Screen. After the first launch
it works offline. A season is kept as it was while it is being played, even if the iPad reloads
the app; going back to the row of seasons starts it fresh next time. An online launch checks for an update. If the download fails or takes
too long, the game opens the cached version. A slow update can finish for the next launch.

## Parent controls

In a season, the faint home button in the top-left corner goes back to the row of seasons: tap
it once to light it up, then tap it again while it is bright. In the row of seasons, hold a finger
still in the top-left corner (under the parents icon) for three seconds to open the controls. Icons: sound on or off,
reduce motion, start every season again (hold), close.

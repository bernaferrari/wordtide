import { memo, useId, type CSSProperties } from 'react'
import type { Postcard } from './boards'
import { cellsOf, COLUMNS, ROWS, type Place, type World } from './engine'

// The picture is drawn in hundredths of a crossword cell, with the origin at
// the top left of the grid, so every row of letters is also a height in the
// landscape. It runs far past the grid to fill wide windows.
const LEFT = -3600
const RIGHT = 4300
const FLOOR = 2400

const wave = (height: number, length: number) => {
  let d = 'M' + (LEFT - length) + ' 0'
  for (let x = LEFT - length; x < RIGHT + length; x += length)
    d += 'q' + length / 4 + ' ' + -height + ' ' + length / 2 + ' 0t' + length / 2 + ' 0'
  return d + 'V' + FLOOR + 'H' + (LEFT - length) + 'Z'
}
const swell = [wave(9, 240), wave(12, 340), wave(15, 460), wave(18, 620)]

const dune = (base: number, height: number, seed: number) => {
  let d = 'M' + LEFT + ' ' + FLOOR
  for (let x = LEFT; x <= RIGHT; x += 50) {
    const lift =
      Math.sin(x / 390 + seed) * 0.5 + Math.sin(x / 173 + seed * 2.3) * 0.22 + Math.sin(x / 811 + seed * 0.7) * 0.4
    d += 'L' + x + ' ' + (base - height * (0.55 + lift * 0.5)).toFixed(1)
  }
  return d + 'L' + RIGHT + ' ' + FLOOR + 'Z'
}
const dunes = [dune(640, 330, 1.2), dune(720, 270, 4.4), dune(800, 190, 2.6)]
const shore = dune(925, 60, 5.1)
const beach = dune(890, 90, 0.4)

type Peak = { x: number; y: number; half: number; foot: number }
const range = (foot: number, height: number, gap: number, seed: number): Peak[] =>
  Array.from({ length: Math.ceil((RIGHT - LEFT) / gap) }, (_, i) => {
    const roll = Math.abs(Math.sin(i * 12.9898 + seed) * 43758.5453) % 1
    const h = height * (0.55 + roll * 0.55)
    return { x: LEFT + i * gap + roll * gap * 0.5, y: foot - h, half: h * 0.92, foot: foot + 300 }
  })
const mountains = [range(640, 470, 430, 2.1), range(730, 350, 390, 7.7), range(800, 210, 350, 4.2)]

function Mountains({ peaks, level }: { peaks: Peak[]; level: string }) {
  return (
    <g style={{ fill: 'var(--' + level + ')' }}>
      {peaks.map(({ x, y, half, foot }) => {
        const slope = (foot - y) / half
        const run = half * (1 + 40 / slope / half)
        return (
          <g key={x}>
            <path d={`M${x} ${y}L${x + run} ${foot}H${x - run}Z`} />
            <path
              className="st-lit"
              d={`M${x} ${y}L${x - run} ${foot}H${x - run * 0.42}L${x - run * 0.2} ${y + (foot - y) * 0.46}L${x - run * 0.25} ${y + (foot - y) * 0.3}Z`}
            />
          </g>
        )
      })}
    </g>
  )
}

const specks = Array.from({ length: 150 }, (_, i) => ({
  x: ((i * 1671) % 5600) - 2450,
  y: ((i * i * 131) % 1000) - 480,
  r: i % 9 === 0 ? 5 : i % 3 === 0 ? 3 : 2,
}))

const move = (x: number, y: number): CSSProperties => ({ transform: `translate(${x}px, ${y}px)` })
const middle = (place: Place) => ({
  x: (place.col + (place.down ? 0.5 : place.size / 2)) * 100,
  y: (place.row + (place.down ? place.size / 2 : 0.5)) * 100,
})

function Cloud({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <path d="M-190 0C-190 -34 -158 -46 -134 -40C-128 -82 -72 -96 -44 -66C-18 -112 62 -106 72 -52C104 -66 134 -44 132 -20C160 -26 188 -14 190 0Z" />
      <path opacity=".55" d="M-130 14H92C92 24 84 30 72 30H-106C-120 30 -130 24 -130 14Z" />
    </g>
  )
}

/** A gaff-rigged sail tall enough to carry a word, or a hull long enough for one. */
function Boat({ place, level }: { place: Place; level: number }) {
  const foot = level - place.row
  return (
    <g className="st-rides" style={move(place.col * 100, place.row * 100)}>
      <g className="st-bob" style={{ transformOrigin: `${place.down ? 50 : 200}px ${foot * 100}px` }}>
        {place.down ? (
          <>
            <path className="st-jib" d={`M-14 -34C-52 120 -104 230 -168 ${foot * 100 - 42}L-14 ${foot * 100 - 42}Z`} />
            <path className="st-sail" d={`M-8 -26L112 -66C122 110 142 260 176 ${foot * 100 - 42}H-8Z`} />
            <path
              className="st-seam"
              d={`M-8 ${foot * 33}L132 ${foot * 33 - 16}M-8 ${foot * 66}L154 ${foot * 66 - 8}`}
            />
            <path className="st-mast" d={`M-11 -78V${foot * 100 - 10}`} />
            <path className="st-flag" d="M-11 -78L-66 -64L-11 -48Z" />
            <path
              className="st-hull"
              d={`M-176 ${foot * 100 - 30}H196C182 ${foot * 100 + 22} 156 ${foot * 100 + 46} 120 ${foot * 100 + 46}H-96C-134 ${foot * 100 + 46} -164 ${foot * 100 + 16} -176 ${foot * 100 - 30}Z`}
            />
            <path className="st-stripe" d={`M-172 ${foot * 100 - 14}H190`} />
          </>
        ) : (
          <>
            <path className="st-mast" d="M330 0V-150" />
            <path className="st-flag" d="M330 -150L250 -128L330 -104Z" />
            <path className="st-jib" d="M42 0V-62H176V0ZM60 -62V-92H140V-62Z" />
            <path className="st-lamp" d="M62 -42H88V-18H62ZM112 -42H138V-18H112Z" />
            <path className="st-hull" d="M-46 0H452C440 62 410 124 362 124H42C-6 124 -34 70 -46 0Z" />
            <path className="st-stripe" d="M-44 10H450" />
          </>
        )}
      </g>
    </g>
  )
}

function Kite({ place, wind }: { place: Place; wind: number }) {
  return (
    <g className="st-rides" style={move(middle(place).x, middle(place).y)}>
      <g className="st-hover">
        <path
          className="st-string"
          d={`M0 260C${-wind * 60 - 20} 420 ${-wind * 190 - 30} 500 ${-wind * 260 - 60} 760`}
        />
        <path className="st-kite" d="M0 -270L148 -40L0 262L-148 -40Z" />
        <path className="st-kite-lit" d="M0 -270L-148 -40L0 262Z" />
        <path
          className="st-bow"
          d="M-18 318L-62 296V342ZM-18 318L26 296V342ZM-54 394L-96 370V416ZM-54 394L-12 372V418Z"
        />
      </g>
    </g>
  )
}

const Reed = ({ x, h, lean }: { x: number; h: number; lean: number }) => (
  <g>
    <path d={`M${x} 0q${lean * 0.2} ${-h * 0.6} ${lean} ${-h}`} />
    <path className="st-head" d={`M${x + lean} ${-h}l${lean * 0.12} -46`} />
  </g>
)

type Props = { card: Postcard; world: World; seats: readonly number[]; view: string; still?: boolean }

export const Scene = memo(function Scene({ card, world, seats, view, still }: Props) {
  const { level, hour, wind, places } = world
  // Many prints share the wall, each with its own colours.
  const id = useId()
  const at = (word: string) => {
    const seat = seats[card.words.indexOf(word)] ?? -1
    return seat >= 0 && places[seat].open ? places[seat] : undefined
  }
  const sea = level * 100
  const sunPlace = at('SUN')
  const sun = sunPlace ? middle(sunPlace) : at('LIGHT') ? { x: 545, y: 70 } : { x: 350, y: sea + 260 }
  if (hour === 'night') sun.y = Math.max(sun.y, sea + 200)
  const moonX = sun.x > 350 ? 90 : 610
  const moonY = Math.max(-96, Number(view.split(' ')[1]) + 165)
  const shine = hour === 'night' ? moonX : sun.x
  const star = at('STAR')
  /** A star keeps clear of the sea, however high the tide has carried it. */
  const starY = star ? Math.min(middle(star).y, sea - 330) : 0
  const hill = at('HILL')
  const gale = at('WIND')
  const fish = at('FISH')
  const reef = at('REEF')
  const boat = card.slots.findIndex(slot => slot.ride === 'water' || slot.ride === 'both')
  const kite = card.slots.findIndex(slot => slot.ride === 'wind')
  /** Things that stand on the horizon come up out of the sea when they are named. */
  const stands = (word: string, x: number) => ({
    className: 'st-rises' + (at(word) ? ' st-here' : ''),
    transform: `translate(${x} 0)`,
  })

  return (
    <svg
      className={'st-scene' + (still ? ' st-still' : '')}
      viewBox={view}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true">
      <defs>
        <linearGradient id={id + 'sky'} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-260" y2="640">
          <stop style={{ stopColor: 'var(--s1)' }} />
          <stop offset=".52" style={{ stopColor: 'var(--s2)' }} />
          <stop offset="1" style={{ stopColor: 'var(--s3)' }} />
        </linearGradient>
        <linearGradient id={id + 'water'} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="760">
          <stop style={{ stopColor: 'var(--w1)' }} />
          <stop offset="1" style={{ stopColor: 'var(--w2)' }} />
        </linearGradient>
        <linearGradient id={id + 'ray'} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#fff" stopOpacity=".2" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x={LEFT} y="-2000" width={RIGHT - LEFT} height="5000" fill={`url(#${id}sky)`} />

      <g className="st-stars">
        {specks.map((speck, i) => (
          <circle key={i} cx={speck.x} cy={speck.y} r={speck.r} style={{ animationDelay: (i % 11) * -0.7 + 's' }} />
        ))}
      </g>
      <g className="st-moon" style={move(moonX, hour === 'night' ? moonY : sea + 200)}>
        <circle r="150" opacity=".07" />
        <circle r="104" opacity=".09" />
        <path d="M22 -66A70 70 0 1 0 66 28A58 58 0 1 1 22 -66Z" />
      </g>
      <g className="st-sun" style={move(sun.x, sun.y)}>
        <circle r="390" opacity=".09" />
        <circle r="282" opacity=".13" />
        <circle r="176" />
      </g>
      {star && (
        <g className="st-star" style={move(middle(star).x, starY)}>
          <path d="M0 -300C6 -60 40 -20 270 0C40 20 6 60 0 300C-6 60 -40 20 -270 0C-40 -20 -6 -60 0 -300Z" />
          <circle r="190" />
        </g>
      )}

      <g className="st-clouds" style={move(wind * 150, 0)}>
        <g className="st-drift">
          <Cloud x={90} y={70} size={0.9} />
          <Cloud x={720} y={210} size={0.7} />
          <Cloud x={-520} y={190} size={1.25} />
          <Cloud x={1330} y={40} size={1.3} />
          <Cloud x={-1450} y={30} size={1.05} />
          <Cloud x={2200} y={180} size={1.1} />
        </g>
      </g>

      {card.land === 'peaks' ? (
        <>
          <Mountains peaks={mountains[0]} level="far" />
          <Mountains peaks={mountains[1]} level="mid" />
          <Mountains peaks={mountains[2]} level="near" />
        </>
      ) : (
        ['far', 'mid', 'near'].map((tone, i) => <path key={tone} d={dunes[i]} style={{ fill: `var(--${tone})` }} />)
      )}
      <g className="st-rises" style={hill ? move(middle(hill).x, sea) : move(500, sea + 500)}>
        <path className="st-hill" d="M-560 200C-330 160 -260 -390 0 -390S330 160 560 200Z" />
        <path className="st-hill-lit" d="M-560 200C-330 160 -260 -390 0 -390C-90 -300 -110 40 -250 200Z" />
      </g>

      <g className="st-rides" style={move(0, sea)}>
        <g {...stands('STONE', card.words.includes('HOME') ? 330 : 640)}>
          <path
            className="st-rock"
            d="M-150 40L-128 -120L-92 -168L-60 -132L-40 40ZM-20 40L4 -210L44 -262L86 -216L112 40ZM126 40L146 -76L178 -100L206 40Z"
          />
          <path
            className="st-rock-lit"
            d="M-150 40L-128 -120L-92 -168L-104 40ZM-20 40L4 -210L44 -262L30 40ZM126 40L146 -76L178 -100L160 40Z"
          />
        </g>
        <g {...stands('COVE', 700)}>
          <path
            className="st-rock"
            d="M-250 50C-236 -190 -120 -290 40 -286C210 -280 300 -160 330 50H190C186 -80 120 -152 20 -150C-70 -148 -124 -70 -128 50Z"
          />
          <path className="st-rock-lit" d="M-250 50C-236 -190 -120 -290 40 -286C-80 -240 -170 -140 -186 50Z" />
        </g>
        <g {...stands('ISLE', 90)}>
          <path className="st-rock" d="M-230 40C-190 -30 -90 -66 0 -64S196 -20 236 40Z" />
          <path className="st-sand" d="M-190 14C-120 -28 -60 -46 10 -46C80 -44 150 -14 196 18Z" />
          <path className="st-trunk" d="M6 -48C2 -140 22 -210 60 -262M-30 -44C-40 -110 -58 -148 -86 -180" />
          <path
            className="st-palm"
            d="M60 -262C10 -312 -50 -300 -74 -254C-34 -274 14 -272 60 -262C20 -258 -22 -226 -28 -178C2 -218 34 -240 60 -262C54 -222 70 -186 100 -168C96 -206 82 -240 60 -262C98 -252 128 -224 138 -186C150 -232 116 -266 60 -262C98 -282 142 -280 172 -254C156 -304 104 -312 60 -262C72 -300 60 -330 34 -348C28 -314 38 -286 60 -262Z"
          />
          <path
            className="st-palm"
            d="M-86 -180C-122 -212 -164 -202 -180 -168C-150 -184 -118 -184 -86 -180C-114 -174 -140 -150 -142 -118C-124 -146 -104 -164 -86 -180C-88 -152 -76 -128 -56 -116C-58 -142 -70 -166 -86 -180C-60 -174 -40 -156 -34 -130C-24 -162 -46 -184 -86 -180C-62 -200 -34 -196 -18 -178C-28 -212 -60 -216 -86 -180Z"
          />
        </g>
        <g {...stands('HOME', 560)}>
          <path className="st-rock" d="M-210 40C-170 -20 -80 -40 20 -40S190 -10 220 40Z" />
          <path className="st-wall" d="M-84 -36V-150L0 -226L84 -150V-36Z" />
          <path className="st-roof" d="M-108 -138L0 -238L108 -138L92 -122L0 -206L-92 -122ZM40 -214V-256H66V-190Z" />
          <path className="st-lamp" d="M-50 -120H-14V-80H-50ZM18 -120H54V-36H18Z" />
          <path className="st-smoke" d="M53 -270C30 -300 82 -322 58 -354S70 -404 52 -430" />
        </g>
        <g {...stands('TREE', 640)}>
          <g className="st-pines">
            <path d="M-60 60V-60L-150 -40L-92 -150H-130L-60 -290L10 -150H-28L30 -40L-60 -60ZM90 60V-30L20 -14L64 -100H36L90 -210L144 -100H116L160 -14L90 -30Z" />
          </g>
        </g>
        <g {...stands('PIER', 560)}>
          <path
            className="st-pier"
            d="M-300 -66H900V-44H-300ZM-270 -44H-250V200H-270ZM-90 -44H-70V200H-90ZM90 -44H110V200H90ZM270 -44H290V200H270ZM450 -44H470V200H450Z"
          />
          <path className="st-roof" d="M-282 -66V-140H-272V-66ZM-296 -140L-277 -166L-258 -140Z" />
          <circle className="st-lamp" cx="-277" cy="-128" r="13" />
        </g>
      </g>

      {kite >= 0 && places[kite].open && <Kite place={places[kite]} wind={wind} />}
      <g
        className={'st-streaks' + (gale && wind ? ' st-here' : '')}
        style={{ transform: `translateX(350px) scaleX(${wind || 1})` }}>
        <path pathLength="1" d="M-700 60H180C290 60 300 -46 220 -46C168 -46 160 14 204 20" />
        <path pathLength="1" d="M-900 236H330C452 236 458 116 374 118C322 120 322 176 360 180" />
        <path pathLength="1" d="M-620 420H60C160 420 172 512 98 512C56 512 48 466 80 458" />
        <path pathLength="1" d="M-1500 330H-420M500 340H1500M-1700 130H-800M620 60H1700" />
      </g>

      <g className="st-rides" style={move(0, sea)}>
        <g className="st-water">
          <path className="st-swell-a" d={swell[0]} fill={`url(#${id}water)`} opacity=".86" />
          <g className="st-glints" style={move(shine, 0)}>
            {Array.from({ length: 15 }, (_, i) => {
              const half = 128 - i * 5 + Math.sin(i * 7.3) * 46
              return (
                <rect
                  key={i}
                  x={Math.sin(i * 4.1) * 34 - half}
                  y={18 + i * 26 + i * i * 0.7}
                  width={half * 2}
                  height={7 + i * 0.35}
                  style={{ opacity: 0.62 - i * 0.036, animationDelay: i * -0.6 + 's' }}
                />
              )
            })}
          </g>
        </g>
      </g>

      {at('ECHO') && (
        <g className="st-echo" transform={`translate(350 ${sea + 34})`}>
          {[0, 1, 2, 3].map(i => (
            <ellipse key={i} rx="420" ry="54" style={{ animationDelay: i * -1.5 + 's' }} />
          ))}
        </g>
      )}

      {boat >= 0 && <Boat place={places[boat]} level={level} />}

      <g className="st-rides" style={move(0, sea)}>
        <g className={'st-water st-front' + (at('WAVES') ? ' st-rough' : '')}>
          <path className="st-swell-b" d={swell[1]} transform="translate(0 74)" />
          <path className="st-swell-c" d={swell[2]} transform="translate(0 190)" />
          <path className="st-swell-d" d={swell[3]} transform="translate(0 350)" />
        </g>
        <g className="st-rays" opacity={level <= 4 ? 1 : 0}>
          <path
            d="M60 30L190 30L-60 900H-330ZM330 30L400 30L320 900H150ZM560 30L720 30L860 900H560Z"
            fill={`url(#${id}ray)`}
          />
        </g>
      </g>

      <g className={'st-reef st-grows' + (reef ? ' st-here' : '')} transform="translate(0 860)">
        <path
          className="st-coral-a"
          d="M20 40C10 -60 -40 -80 -50 -150M20 -20C40 -90 80 -100 78 -170M14 -50C10 -120 20 -150 12 -210M640 40C640 -70 700 -90 706 -170M642 -30C610 -90 590 -110 592 -164"
        />
        <path
          className="st-coral-b"
          d="M150 40C130 -70 190 -130 250 -120C330 -110 340 -30 320 40ZM430 40C420 -20 460 -66 510 -62C566 -58 580 -10 566 40Z"
        />
        <path
          className="st-coral-c"
          d="M360 40C350 -60 392 -100 380 -190M400 40C420 -50 406 -90 430 -150M-120 40C-140 -60 -100 -120 -124 -200M-160 40C-170 -30 -190 -60 -180 -120M800 40C790 -60 830 -100 816 -200"
        />
      </g>
      {(fish || reef) && (
        <g className="st-shoal">
          {[
            [110, 640, 1],
            [240, 585, 0.7],
            [210, 700, 0.8],
            [350, 660, 0.62],
            [30, 730, 0.66],
          ].map(([x, y, size], i) => (
            <g key={i} transform={`translate(${x} ${Math.max(y, sea + 90 + i * 34)}) scale(${size})`}>
              <path
                className={i % 2 ? 'st-fish-b' : 'st-fish-a'}
                d="M-62 0C-30 -40 30 -38 58 0C30 38 -30 40 -62 0ZM-50 0L-98 -32V32Z"
              />
              <circle cx="32" cy="-8" r="5" fill="#fff6e2" />
            </g>
          ))}
        </g>
      )}
      <g className={'st-rain' + (at('RAIN') ? ' st-here' : '')}>
        <g>
          {Array.from({ length: 120 }, (_, i) => (
            <path key={i} d={`M${((i * 397) % 3900) - 1500} ${((i * 211) % 1500) - 900}l-16 78`} />
          ))}
        </g>
      </g>

      <g className={'st-gulls' + (hour !== 'night' && (at('SEA') || at('SHORE')) ? ' st-here' : '')}>
        <path d="M560 -90q34 -34 62 0q30 -34 66 -2M650 -10q24 -24 44 0q22 -24 48 -2M20 -130q26 -26 48 0q24 -26 52 -2" />
      </g>

      <path className={'st-beach' + (at('SAND') || at('SHORE') ? ' st-here' : '')} d={beach} />
      <g className={'st-reeds st-grows' + (at('REEDS') ? ' st-here' : '')} transform="translate(0 930)">
        {[-70, -34, 4, 40, 84, 590, 630, 664, 706, 744].map((x, i) => (
          <Reed key={x} x={x} h={210 + ((i * 47) % 130)} lean={(i % 2 ? 1 : -1) * (14 + ((i * 13) % 24))} />
        ))}
      </g>
      <path className="st-shore" d={shore} />
      <g className={'st-fire st-grows' + (at('REST') ? ' st-here' : '')} transform="translate(590 905)">
        <circle r="150" opacity=".12" cy="-20" />
        <circle r="84" opacity=".2" cy="-20" />
        <path
          className="st-flame"
          d="M0 20C-46 20 -46 -26 -18 -52C-16 -30 -4 -34 -4 -52C-6 -78 10 -90 18 -104C16 -70 48 -46 42 -8C38 14 20 20 0 20Z"
        />
        <path className="st-log" d="M-52 26L48 10M-46 8L54 28" />
      </g>
    </svg>
  )
})

/** The finished crossword, lettered straight onto a small print of the scene. */
export function Lettering({ card, world }: { card: Postcard; world: World }) {
  const letters = new Map<number, string>()
  card.words.forEach((word, w) => {
    if (card.answer[w] < 0) return
    cellsOf(world.places[card.answer[w]]).forEach((cell, i) => letters.set(cell, word[i]))
  })
  return (
    <svg className="st-lettering" viewBox={`-60 -140 ${COLUMNS * 100 + 120} ${ROWS * 100 + 240}`} aria-hidden="true">
      {[...letters.keys()].map(cell => (
        <rect key={cell} x={(cell % COLUMNS) * 100} y={Math.floor(cell / COLUMNS) * 100} width="100.5" height="100.5" />
      ))}
      {[...letters].map(([cell, letter]) => (
        <text key={cell} x={(cell % COLUMNS) * 100 + 50} y={Math.floor(cell / COLUMNS) * 100 + 76}>
          {letter}
        </text>
      ))}
    </svg>
  )
}

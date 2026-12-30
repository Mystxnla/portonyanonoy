import { MathUtils, Quaternion, Vector3 } from 'three'

const vec = (x, y, z) => new Vector3(x, y, z)
const xAxis = vec(1, 0, 0), yAxis = vec(0, 1, 0), zAxis = vec(0, 0, 1)
const rotate = (axis, radians) => new Quaternion().setFromAxisAngle(axis, radians)
const smooth = (t, a, b) => MathUtils.smootherstep(t, a, b)
const position = bone => bone.getWorldPosition(new Vector3())
const orientation = bone => bone.getWorldQuaternion(new Quaternion())
// Four breaths and two glances in the 800-frame city idle cycle.
const idlePeriod = 800 / 60
const cycle = seconds => ((seconds % idlePeriod) + idlePeriod) % idlePeriod
function glance(seconds) {
  const t = cycle(seconds)
  const window = smooth(t,.45,1.62) - smooth(t,2.64,4.04)
  const page = smooth(t,6.46,7.91) - smooth(t,10.82,11.95)
  return window - .67 * page
}

function eyelids(seconds) {
  const t = cycle(seconds)
  const blink = start => smooth(t,start,start+.079) - smooth(t,start+.113,start+.274)
  return blink(.55) + blink(4.13) + blink(8.05) + blink(11.46)
}

export const sipDuration = 6.4
export const table = 14.85
export const cupRest = vec(2.38, table + 1.09, 3.84)
export const radius = .57

// Solve the two bone chain in world space. Only rotations change, including
// on the twist joints between the PMX shoulder, elbow and wrist.
function arm(model, side) {
  const bone = name => model.getObjectByName(side + name)
  const upper = bone('腕'), elbow = bone('ひじ'), wrist = bone('手首')
  const twists = [1,2,3].map(i=>bone('手捩'+i))
  const roll = bone('手捩')
  const axis = position(wrist).sub(position(elbow)).normalize()
  const first = position(upper).distanceTo(position(elbow))
  const second = position(elbow).distanceTo(position(wrist))
  const sign = side === '左' ? 1 : -1
  const restingPole = vec(sign * 1.15, -1.1, -.88)
  const fingers = ['人指', '中指', '薬指', '小指'].map(name =>
    ['１','２','３'].map(n => bone(name + n)))
  const thumb = bone('親指０'), knuckle = bone('親指１'), tip = bone('親指先')
  function aim(joint, child, target) {
    joint.quaternion.identity()
    const origin = position(joint)
    const from = position(child).sub(origin).normalize()
    const to = target.clone().sub(origin).normalize()
    const parent = orientation(joint.parent)
    joint.quaternion.copy(parent.clone().invert())
      .multiply(new Quaternion().setFromUnitVectors(from, to)).multiply(parent)
  }
  return (target, hand, grip, lift, time, phase, prop) => {
    roll.quaternion.identity()
    const pole = restingPole.clone().lerp(vec(sign * .86, -1.55, .8), Math.abs(lift))
    const root = position(upper)
    const direction = target.clone().sub(root)
    const distance = Math.min(first + second - .001, direction.length())
    direction.normalize()
    const along = (first ** 2 - second ** 2 + distance ** 2) / (2 * distance)
    const bend = pole.clone().addScaledVector(direction, -pole.dot(direction)).normalize()
    const joint = root.addScaledVector(direction, along)
      .addScaledVector(bend, Math.sqrt(Math.max(0, first ** 2 - along ** 2)))
    aim(upper, elbow, joint)
    aim(elbow, wrist, target)
    wrist.quaternion.copy(orientation(wrist.parent).invert()).multiply(hand)
    // Spread pronation along the forearm without moving the palm off the handle.
    const twist = sign*(.19+.28*(smooth(time,.28,1.18)-smooth(time,5.02,6.17))+.12*lift)
    twists.forEach((joint,i)=>joint.quaternion.setFromAxisAngle(axis,twist*(i+1)/4))
    roll.quaternion.setFromAxisAngle(axis,twist)
    wrist.quaternion.premultiply(roll.quaternion.clone().invert())
    fingers.forEach((chain, i) => {
      const curl = [.13, .19, .1]
      chain.forEach((part, j) => {
        const delay = (2*i+j)/60
        const close = sign<0 ? grip : smooth(time,1.13+delay,1.33+delay)-smooth(time,4.97+i/30,5.2+i/30)
        const flex = .043*Math.sin(phase*3+i*.67-j*.28)*(1-close)
        const bend = sign<0 ? [.92,1.28,.74] : [
          [.84,1.09,.65], [.89,1.19,.71], [.76,1.06,.61], [.49,.77,.42]
        ][i]
        part.rotation.z = -sign * (curl[j] + .03*i + close*bend[j]+flex)
      })
    })
    thumb.rotation.set(0, 0, -sign * .15)
    knuckle.rotation.z = -sign * .22
    const natural = thumb.quaternion.clone()
    const contact = sign === 1 ? vec(-.32, .38, .87).applyQuaternion(prop) : vec(-.15, .09, .91).applyQuaternion(prop)
    aim(thumb, tip, position(wrist).add(contact))
    thumb.quaternion.slerp(natural, 1 - Math.min(1, grip * 1.7))
  }
}

// PMX rest hands point diagonally outwards. Roll the thumb up before closing.
function palm(sign, roll, yaw) {
  return rotate(yAxis, yaw).multiply(rotate(xAxis, roll)).multiply(rotate(zAxis, sign * .685))
}

export function createPose(model, cup, sticks, bite) {
  const bones = new Map()
  model.traverse(node => { if (node.isBone) bones.set(node.name, node) })
  const bone = name => bones.get(name)
  const left = arm(model, '左'), right = arm(model, '右')
  const faces = []
  model.traverse(node => {
    if (node.morphTargetInfluences) faces.push(node.morphTargetInfluences)
  })
  const head = bone('頭')
  const idleHand = palm(1, -.06, -2.5)
  const holding = palm(1, -Math.PI / 2, -Math.PI / 2)
  const restSticks = new Quaternion().setFromUnitVectors(yAxis,vec(-.79,.45,-.46).normalize()).invert()
  const reachAt = t => smooth(t, .23, 1.18) - smooth(t, 5.2, 6.18)
  const liftAt = t => smooth(t, 1.53, 2.84) - smooth(t, 3.64, 4.94)
  for (const side of ['左', '右']) {
    bone(side + '足D').rotation.x = -1.46
    bone(side + 'ひざD').rotation.x = 1.48
  }

  return (time, seconds, meal) => {
    const reach = reachAt(time), lift = liftAt(time)
    const look = smooth(time, 0, .74) - smooth(time, 5.53, sipDuration)
    const grip = smooth(time, 1.16, 1.38) - smooth(time, 5, 5.22)
    const tilt = smooth(time, 2.78, 3.16) - smooth(time, 3.38, 3.77)
    const biteTime = cycle(seconds) % (idlePeriod / 2)
    const taste = smooth(biteTime,.08,1.68) - smooth(biteTime,2.25,3.92)
    const eat = meal * taste * (1 - smooth(time,0,1.18) + smooth(time,5.22,sipDuration))
    const idle = (1 - smooth(time, 0, .92) + smooth(time, 5.25, sipDuration)) * (1 - meal)
    const phase = seconds * Math.PI * 2 / idlePeriod
    const breath = Math.sin(phase*4) + .24*Math.sin(phase*3)
    const shift = .028*Math.sin(phase*2)*idle
    const glanceNow = glance(seconds) * idle
    const shoulders = glance(seconds - .16) * idle
    const glanceEyes = glance(seconds + .14) * idle
    const follow = reachAt(time - .14) - reach + liftAt(time - .18) - lift
    const sway = glance(seconds - .32)*idle - glanceNow
    const lean = smooth(time,.12,1.05) - smooth(time,5.32,6.37)
    bone('上半身').rotation.set(.066 + .046*lean - .045*lift + .012*breath, -.055*shoulders+shift, .032*shoulders+shift*.5)
    bone('上半身2').rotation.set(.01*Math.sin(phase*4-.48), .17*look - .16*lift - .09*eat - .107*shoulders, -.03*lean)
    bone('左肩').rotation.y = -.16 * (smooth(time, .1, .9) - smooth(time, 5.25, 6.22))
    bone('左肩').rotation.z = .095*lift + .017*breath
    bone('右肩').rotation.z = -.028*breath + .04*shoulders
    bone('首').rotation.set(-.066*glanceNow, -.085*glanceNow, .042*glanceNow)
    head.rotation.set(
      .23 - .23*lift - .12*tilt - .14*eat - .23*Math.max(glanceNow,0) + .023*idle*Math.sin(phase*2),
      .3*(look - lift) - .09*eat - .34*glanceNow + .035*idle*Math.sin(phase*3),
      -.052 + .05*look + .078*glanceNow + .015*breath
    )
    for (const side of ['左','右']) {
      bone(side + '目').rotation.set(.22 - .18*lift - .13*eat - .17*Math.max(0,glanceEyes), .15*(look-lift) - .16*glanceEyes, 0)
      const drift = .023*Math.sin(phase*4-.42) + .34*follow - .31*sway
      bone(side + '侧发2').rotation.set(-.055*glanceNow + .043*lift, 0, drift)
      bone(side + '侧发3').rotation.z = .55*drift + .013*Math.sin(phase*5)
      bone(side + '外套1-2').rotation.set(.026*breath + .17*follow, .08*shoulders, .21*sway)
      bone(side + '外套1-3').rotation.z = .13*sway + .16*follow
    }
    bone('中刘海2').rotation.z = .055*follow - .09*sway
    bone('发带1-1').rotation.set(.4-.055*glanceNow, .09*Math.sin(phase*3)+.6*follow-.55*sway, .05)
    bone('发带1-3').rotation.z = .16*follow + .19*sway
    bone('领带2').rotation.z = .018*breath + .25*follow - .11*sway
    bone('耳坠').rotation.z = .13*sway - .25*follow
    const frame = cycle(seconds)*60
    const hold = (a,b,c,d) => smooth(time,a,b)-smooth(time,c,d)
    const sip = hold(2.42,2.88,3.48,3.9)
    const smile = .32*idle*(smooth(frame,75,138)-smooth(frame,202,275))+.38*hold(3.9,4.63,5.17,6.3)
    for(const side of ['左','右']){
      bone(side+'目').rotation.y += .086*hold(.017,.18,.82,1.4)
      bone(side+'外套1-4').rotation.z = .06*sway + .19*follow
    }
    bone('发带1-2').rotation.x = -.49 + .21*glanceNow - .19*hold(.1,1.08,1.4,2.35) + .25*hold(2.37,3.42,3.6,4.4) - .14*hold(4.42,5.28,5.44,6.4)
    bone('发带1-4').rotation.z = .04-.2*glanceNow+.15*hold(.23,1.37,1.5,2.3)-.2*hold(2.3,3,3.4,4.8)
    const blink = Math.max(eyelids(seconds),meal*.72*(smooth(biteTime,1.67,1.84)-smooth(biteTime,1.94,2.25)))
    for (const face of faces) {
      face[0] = Math.max(blink, tilt, .12 * (1 - look) - .12*glanceNow)
      face[1] = .29*smooth(eat,.78,1)+.115*hold(2.08,2.55,2.78,3.05)+.082*hold(3.63,3.98,4.17,4.52)
      face[2] = .35*sip
      face[3] = smile
      face[4] = .16*hold(0,.65,1.32,2.37)
      face[5] = .09*idle*(smooth(frame,396,471)-smooth(frame,593,680))
      face[6] = .065*smile
      face[7] = .19*sip
    }
    const lips = head.localToWorld(vec(0, .06, 1.105))
    cup.rotation.set(-.38 * tilt, -.36 * lift, 0)
    const rim = vec(0, 0, -radius).applyAxisAngle(xAxis, cup.rotation.x)
    cup.position.copy(cupRest).lerp(lips.clone().sub(rim), lift)
    cup.position.z += .69 * Math.sin(Math.PI * lift)
    cup.position.y += .31 * Math.sin(Math.PI * lift)
    // The grip point is defined in cup space, independent of the camera.
    const gripPoint = cup.localToWorld(vec(1.33, -.51, -.89))
    const target = vec(1.88, table + .45, 2.69).lerp(gripPoint, reach)
    target.z += .10 * shoulders * (1-reach)
    target.y += 1.04 * Math.sin(reach * Math.PI)
    target.x += .65 * Math.sin(reach * Math.PI)
    target.z -= 1.14 * Math.sin(reach * Math.PI)
    const hand = cup.quaternion.clone().multiply(holding)
    left(target, idleHand.clone().slerp(hand, reach), grip, lift, time, phase,cup.quaternion)

    const stir = idle * (smooth(cycle(seconds),6.59,7.96) - smooth(cycle(seconds),10.94,12.15))
    const tip = vec(-1.97-.27*stir,table+.98+.14*stir,3.76-.18*stir).lerp(lips,eat)
    tip.z += .65 * Math.sin(eat * Math.PI)
    sticks.position.copy(tip)
    const handle = vec(-.79, .45 - .32*eat + .045*stir + .012*breath, -.46 + .76*eat + .07*shoulders).normalize()
    sticks.quaternion.setFromUnitVectors(yAxis, handle)
    sticks.quaternion.multiply(rotate(yAxis,1.35*eat))
    const turn = sticks.quaternion.clone().multiply(restSticks)
    const other = tip.clone().addScaledVector(handle,1.65).add(vec(.22,-.12,-.95).applyQuaternion(turn))
    right(other, palm(-1,-1.32,1.32).premultiply(turn), .75, .8*eat, time, phase,turn)
    bite.visible = eat > .04 && eat < .97 && biteTime < 1.68
  }
}

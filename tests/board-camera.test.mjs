import assert from 'node:assert/strict';
import {boardHalfHeight, maxTilt, maxYaw, treeClearsBoard} from '../src/board-camera.mjs';

let views = 0;
for (const aspect of [0.45, 0.8, 1, 1.6, 2.5, 4]) {
  for (const yaw of [-maxYaw, -0.1, 0, Math.PI/12, maxYaw]) {
    for (const tilt of [0, Math.PI/5, maxTilt]) {
      const half = boardHalfHeight(aspect, yaw, tilt);
      for (const [w, h, y] of [[3.825,4.825,-0.755],[3.825,4.825,0.08],[3.43,4.43,1.38]]) {
        for (const x of [-w,w]) for (const z of [-h,h]) {
          const right = x*Math.cos(yaw) - z*Math.sin(yaw);
          const up = (y-.08)*Math.sin(tilt) - (x*Math.sin(yaw)+z*Math.cos(yaw))*Math.cos(tilt);
          assert.ok(Math.abs(right) < half*aspect && Math.abs(up) < half);
        }
      }
      views++;
    }
  }
}
assert.equal(treeClearsBoard(0, 6, 3), false);
assert.equal(treeClearsBoard(0, -7, 3), true);
console.log(views+' orthographic viewport/orbit combinations passed');

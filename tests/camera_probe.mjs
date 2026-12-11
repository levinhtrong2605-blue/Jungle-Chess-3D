// Browser-side acceptance probe. Capture the actual camera used for the next draw.
const T = await import('three');
export async function attach() {
  const {camera, scene} = await new Promise(resolve => {
    const previous = T.Scene.prototype.onBeforeRender;
    T.Scene.prototype.onBeforeRender = function(renderer, scene, camera, ...args) {
      T.Scene.prototype.onBeforeRender = previous;
      previous.call(this, renderer, scene, camera, ...args);
      resolve({scene, camera});
    };
  });
  const canvas = document.querySelector('#scene canvas');
  const tiles = scene.children.filter(o => Number.isInteger(o.userData.cell));
  function screen(point) {
    const p = point.clone().project(camera), r = canvas.getBoundingClientRect();
    return {x:r.left+(p.x+1)*r.width/2, y:r.top+(1-p.y)*r.height/2};
  }
  return {
    target(i, y) {
      const tile = tiles.find(o => o.userData.cell === i);
      return screen(new T.Vector3(tile.position.x, y, tile.position.z));
    },
    measure() {
      const ray = new T.Raycaster(), decor = scene.children.filter(o => o.isInstancedMesh);
      let visible = 0, obscured = 0;
      for (const tile of tiles) {
        const center = tile.position.clone();
        if ([-.483,.483].every(dx => [-.483,.483].every(dz => {
          const p = new T.Vector3(center.x+dx,center.y+.08,center.z+dz).project(camera);
          return Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z)) < 1;
        }))) visible++;
        for (const y of [.08,.5,1.10]) {
          const point = new T.Vector3(center.x,y,center.z), ndc = point.clone().project(camera);
          ray.setFromCamera(ndc,camera);
          const distance = point.clone().sub(ray.ray.origin).dot(ray.ray.direction);
          if (ray.intersectObjects(decor,false).some(hit => hit.distance < distance)) obscured++;
        }
      }
      const center = new T.Vector3(0,.08,0).project(camera);
      return {ortho:camera.isOrthographicCamera, visible, obscured, zoom:camera.zoom,
        center:[center.x,center.y], direction:camera.getWorldDirection(new T.Vector3()).toArray()};
    }
  };
}

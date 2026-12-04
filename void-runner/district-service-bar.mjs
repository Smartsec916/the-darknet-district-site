// The parent owns the installation, including a load that finishes after the player leaves.
export async function mountBar(B, scene, parent, venue, x, y, z) {
  if (parent.isDisposed() || scene.isDisposed) return;
  const container = await globalThis.VoidAssets.loadContainer({src: 'assets/models/bars/' + venue + '.glb'}, scene);
  if (parent.isDisposed() || scene.isDisposed) { container.dispose(); return; }
  const anchor = new B.TransformNode(venue + '-service-counter', scene);
  anchor.parent = parent;
  anchor.position.set(x, y, z);
  anchor.rotation.y = Math.PI;
  for (const node of container.rootNodes) node.parent = anchor;
  for (const mesh of container.meshes) mesh.isPickable = false;
  container.addAllToScene();
  parent.onDisposeObservable.addOnce(() => container.dispose());
}

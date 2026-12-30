// Compile-only consumer contract: no runtime/browser dependency.
const visibility:SchoolRenderVisibilityAPI=SchoolRenderVisibility;
const camera:RenderCameraCandidate={x:0,y:1.65,z:0,yaw:0,renderStanding:true};
const view=visibility.cameraPlanes(camera,16/9);
const bounds=visibility.actorBounds({x:0,z:5,pose:'standing'},1,0);
const wall=visibility.wallBox({kind:'wall',x:0,y:1.5,z:2,w:4,h:3,d:.2});
if(wall){const result:boolean=visibility.coveredBy(bounds,view,[wall]);void result;}
const visible:boolean=visibility.frustumVisible(null,view);void visible;
const flag:boolean=visibility.standingEye(visibility.cameraPlanes({...camera,renderStanding:undefined},1),0);void flag;
// @ts-expect-error a vector must have exactly three coordinates.
const short:RenderVec3=[1,2];
// @ts-expect-error wall requires depth and vertical dimensions.
visibility.wallBox({kind:'wall',x:0,y:1,z:2,w:2});
// @ts-expect-error standing metadata is boolean, not inferred from height.
visibility.cameraPlanes({...camera,renderStanding:'yes'},1);
// @ts-expect-error only prevalidated opaque wall bounds may prove coverage.
visibility.coveredBy(bounds,view,[{lo:[0,0,0],hi:[1,1,1]}]);
// @ts-expect-error public wall inputs/outputs are read-only.
if(wall)wall.lo[0]=42;
// @ts-expect-error exactly six immutable half-spaces.
if(view)view.planes[6];

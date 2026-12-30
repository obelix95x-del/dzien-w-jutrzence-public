/** Geometry-only conservative visibility; never an authority on simulation, collision or input. */
type RenderVec3 = readonly [number, number, number];
interface RenderActorCandidate {
 readonly x:number; readonly z:number; readonly y?:number;
 readonly galleryPreview?:boolean; readonly seated?:boolean; readonly sitting?:boolean;
 readonly crouching?:boolean; readonly crouchAmount?:number; readonly freeSeat?:unknown;
 readonly pose?:string;
}
interface RenderCameraCandidate {
 readonly x:number; readonly y:number; readonly z:number; readonly yaw:number;
 readonly pitch?:number; readonly renderStanding?:boolean;
}
interface RenderWallCandidate {
 readonly kind:string; readonly x:number; readonly y:number; readonly z:number;
 readonly w:number; readonly h:number; readonly d:number;
 readonly shape?:string; readonly rotX?:number; readonly rotZ?:number;
}
interface RenderAABB { readonly lo:RenderVec3; readonly hi:RenderVec3 }
type RenderHalfSpace=readonly [RenderVec3,number];
type RenderFrustumPlanes=readonly [RenderHalfSpace,RenderHalfSpace,RenderHalfSpace,RenderHalfSpace,RenderHalfSpace,RenderHalfSpace];
interface RenderCameraPlanes {
 readonly eye:RenderVec3; readonly forward:RenderVec3;
 readonly planes:RenderFrustumPlanes; readonly near:number; readonly standing:boolean;
}
interface RenderOpaqueWall extends RenderAABB { readonly rawLo:RenderVec3; readonly rawHi:RenderVec3 }
interface SchoolRenderVisibilityAPI {
 readonly ENVELOPE:Readonly<{r:number;bottom:number;top:number}>;
 actorBounds(actor:RenderActorCandidate|null|undefined,scale:number,baseY:number):RenderAABB|null;
 cameraPlanes(camera:RenderCameraCandidate|null|undefined,aspect:number,fov?:number,near?:number,far?:number):RenderCameraPlanes|null;
 frustumVisible(bounds:RenderAABB|null|undefined,view:RenderCameraPlanes|null|undefined):boolean;
 wallBox(box:RenderWallCandidate|null|undefined):RenderOpaqueWall|null;
 standingEye(view:RenderCameraPlanes|null|undefined,baseY:number):boolean;
 coveredBy(bounds:RenderAABB|null|undefined,view:RenderCameraPlanes|null|undefined,walls:readonly RenderOpaqueWall[]):boolean;
}
interface Window { SchoolRenderVisibility:SchoolRenderVisibilityAPI }
declare var SchoolRenderVisibility:SchoolRenderVisibilityAPI;

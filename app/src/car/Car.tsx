import { useGLTF } from "@react-three/drei";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef, type RefObject } from "react";
import { BufferAttribute, Mesh as ThreeMesh, MeshPhysicalMaterial, MeshStandardMaterial as Standard, PlaneGeometry, Vector3, type Material, type Mesh, type MeshStandardMaterial, type Object3D } from "three";
import type { Build } from "../build/catalog";
import { factory, type CarSpec } from "../cars";
import { stanceOf, type Stance } from "../build/tune";
import { applyPose, follow, touched } from "./apply";
import type { SpotId } from "./Hotspots";
import { Hinges, HINGED, OPENINGS, type Amounts, type OpeningId } from "./openings";
import { lettersReady } from "./garage/livery";
import { Paint, plateTexture } from "./paint";
import { type Lights, wireLamps } from "./lamps";
import { PARKED, ROLL, shakeAt, useMotion, type Ride } from "./motion";
import { hideInDoor } from "./pane";
import { assertNodes, nodesIn } from "./parts";
import { front as revealed, frontAt, PAUSE, REVEAL, revealable } from "./reveal";
import { Glide } from "./stance";
import { carbonTexture } from "./textures";
import { Installer, type Pose } from "./timeline";

export const modelUrl = (car: CarSpec) => `${import.meta.env.BASE_URL}models/${car.model}`;

/** Uma preparação por modelo: ela troca materiais, e repetir deixaria a anterior sem efeito. */
const prepared = new WeakMap<Object3D, ReturnType<typeof build3d>>();
function prepare(scene: Object3D, car: CarSpec) {
  const done = prepared.get(scene) ?? build3d(scene, car);
  prepared.set(scene, done);
  return done;
}

function build3d(scene: Object3D, car: CarSpec) {
  const names = nodesIn(car);
  const nodes = new Map<string, Object3D>();
  const materials = new Map<string, MeshStandardMaterial>();
  const rimMaterials = new Set<MeshStandardMaterial>();
  scene.traverse((o) => {
    if (names.includes(o.name)) nodes.set(o.name, o);
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    const mat = mesh.material as MeshStandardMaterial;
    materials.set(mat.name, mat);
    if (mat.name === "rim" || mat.name === "wheel") rimMaterials.add(mat);
  });
  assertNodes([...nodes.keys()], car);
  for (const name of car.inside) nodes.get(name)!.traverse((o) => (o.castShadow = false));
  const shine = wireLamps(materials);

  for (const id of car.openings) {
    if (HINGED.includes(id)) continue;
    const glass = nodes.get(OPENINGS[id].node) as Mesh;
    glass.userData.pane = hideInDoor(glass);
  }

  const paintwork = new Paint(car);
  paintwork.attach(nodes);
  const plate = plateTexture();
  const plateMesh = new ThreeMesh(new PlaneGeometry(0.33, 0.165), new Standard({ map: plate.map, roughness: 0.45 }));
  plateMesh.position.set(...car.plate);
  plateMesh.rotation.set(0, Math.PI, 0);
  nodes.get("body")!.add(plateMesh);
  // rodas: cor de fábrica guardada para poder voltar
  const rims = [...rimMaterials].map((m) => ({ m, color: m.color.clone(), map: m.map }));
  let look: Build = {};
  const dress = (build: Build, cut: boolean) => {
    look = build;
    paintwork.set(build, cut);
    for (const { m, color, map } of rims) {
      const wanted = build.rim ? null : map;
      if (m.map !== wanted) (m.map = wanted), (m.needsUpdate = true);
      if (build.rim) m.color.set(`#${build.rim}`);
      else m.color.copy(color);
    }
    plateMesh.visible = Boolean(build.plate);
    if (build.plate) plate.write(build.plate.toUpperCase());
  };
  void lettersReady().then(() => {
    paintwork.draw();
    if (look.plate) plate.write(look.plate.toUpperCase());
  });

  const weave = carbonWing(nodes.get("wing_v2") as Mesh | undefined);
  revealable(scene, weave.material);
  const show = (pose: Pose, open: Amounts, lights: Lights, stance: Stance, ride: Ride) => {
    applyPose(nodes, pose, open, stance, car.size, ride);
    weave.on(pose.carbon);
    shine(lights, pose.lamps);
  };
  return { nodes, show, dress, paintwork };
}

/** Asa ver.2 em CFRP: a mesma peça com trama de carbono, projetada de cima. */
function carbonWing(wing?: Mesh): { on: (on: boolean) => void; material: Material[] } {
  if (!wing) return { on: () => {}, material: [] };
  const paint = wing.material;
  const p = wing.geometry.getAttribute("position");
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) uv.set([p.getX(i) * 22, (p.getZ(i) - p.getY(i)) * 22], i * 2);
  wing.geometry.setAttribute("uv", new BufferAttribute(uv, 2));
  const carbon = new MeshPhysicalMaterial({ map: carbonTexture(), roughness: 0.42, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.04 });
  return { on: (on) => void (wing.material = on ? carbon : paint), material: [carbon] };
}

type Props = {
  car: CarSpec;
  /** Gotas na lataria, de 0 a 1. */
  rain: number;
  build: Build;
  original: boolean;
  still: boolean;
  opened: ReadonlySet<OpeningId>;
  lights: Lights;
  /** Botões sobre o carro, posicionados a cada quadro. */
  spots: RefObject<Map<SpotId, HTMLElement>>;
  onPick: (node: string) => void;
  /** A página de escolha ainda sai da frente: o carro espera para surgir. */
  veiled: boolean;
  /** Pronto para surgir: já foi desenhado uma vez, a parte que engasga. */
  onReady: () => void;
  /** Inteiro à vista. */
  onShown: () => void;
};
const point = new Vector3();
const facing = new Vector3();
const toCamera = new Vector3();

/** Um carro só: para trocar, monte outro (`key`). `original` mostra o carro de fábrica com um corte seco; `still` corta sempre. */
export function Car({ car, rain, build, original, still, opened, lights, spots, onPick, veiled, onReady, onShown }: Props) {
  // sem Draco: evita buscar o decodificador em um servidor externo
  const { scene } = useGLTF(modelUrl(car), false, true);
  const { nodes, show, dress, paintwork } = useMemo(() => prepare(scene, car), [scene, car]);
  const shown = useMemo(() => (original ? factory(car) : build), [original, car, build]);
  const installer = useRef<Installer>(null);
  const hinges = useRef(new Hinges());
  const pose = useRef<Pose>(null);
  const wasOriginal = useRef(original);
  const glide = useRef<Glide>(null);
  const rolling = useMotion((s) => s.on);
  const ride = useRef<Ride>({ ...PARKED });
  const run = useRef(0);
  const frames = useRef(0);
  const shownBy = useRef(-PAUSE / REVEAL);

  useLayoutEffect(() => void (revealed.value = frontAt(shownBy.current)), []);

  useLayoutEffect(() => {
    installer.current ??= new Installer(shown);
    const cut = still || original || wasOriginal.current;
    installer.current.go(shown, cut);
    glide.current ??= new Glide(stanceOf(shown));
    glide.current.go(stanceOf(shown), cut);
    dress(shown, cut);
    wasOriginal.current = original;
    pose.current = installer.current.tick(0);
  }, [shown, original, still, dress]);

  useLayoutEffect(() => paintwork.rain(rain), [paintwork, rain]);

  useLayoutEffect(() => {
    hinges.current.go(opened, still);
  }, [opened, still]);

  useLayoutEffect(() => {
    // parado, a carroceria volta à altura certa; as rodas ficam no ângulo em que pararam
    if (!rolling) ride.current.shake = 0;
    show(pose.current!, hinges.current.amounts, lights, glide.current!.stance, ride.current);
  }, [show, shown, original, still, opened, lights, rolling]);

  useFrame(({ camera, size }, delta) => {
    if (frames.current < 2 && ++frames.current === 2) onReady();
    if (frames.current === 2 && !veiled && shownBy.current < 1) {
      shownBy.current = still ? 1 : Math.min(1, shownBy.current + Math.min(delta, 0.05) / REVEAL);
      revealed.value = frontAt(shownBy.current);
      if (shownBy.current === 1) onShown();
    }
    const moving = installer.current!.busy;
    if (moving) pose.current = installer.current!.tick(delta);
    paintwork.tick(delta);
    if (rolling) {
      const step = Math.min(delta, 0.05);
      run.current += step;
      ride.current.roll = (ride.current.roll + ROLL * step) % (Math.PI * 2);
      ride.current.shake = shakeAt(run.current);
    }
    const busy = moving || hinges.current.busy || glide.current!.busy;
    if (busy) {
      hinges.current.tick(delta);
      glide.current!.tick(delta);
    }
    if (busy || rolling) show(pose.current!, hinges.current.amounts, lights, glide.current!.stance, ride.current);

    const body = nodes.get("body")!;
    for (const [id, el] of spots.current) {
      const spot = car.spots[id];
      if (!spot) continue;
      const { at, faces } = spot;
      const opening = id === "headlights" || id === "taillights" ? undefined : id;
      point.set(...at);
      const front = facing.set(...faces).dot(toCamera.copy(camera.position).sub(point).normalize()) > 0.2;
      if (opening) follow(point, OPENINGS[opening].node, nodes, hinges.current.amounts);
      point.applyQuaternion(body.quaternion).add(body.position);
      point.project(camera);
      el.style.visibility = front && point.z < 1 && Math.abs(point.x) < 0.97 && Math.abs(point.y) < 0.95 ? "visible" : "hidden";
      el.style.transform = `translate(${((point.x + 1) / 2) * size.width}px, ${((1 - point.y) / 2) * size.height}px)`;
    }
  });

  const click = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > 6) return; // foi um giro, não um toque
    const name = touched(e.intersections, nodes);
    if (name) onPick(name);
  };

  // o React esconde o que sai de cena; o modelo fica em cache, então quem leva o esconderijo é o grupo, novo a cada montagem
  return (
    <group onClick={click}>
      <primitive object={scene} />
    </group>
  );
}

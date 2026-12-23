import { Environment } from "@react-three/drei";
import type { ComponentType } from "react";
import type { CarSpec } from "../../cars";
import { Garage, GarageLight } from "../Garage";
import { Develop, Lights } from "./Common";
import { Meet, MeetLight } from "./Meet";
import { STAGES, type StageId } from "./stages";
import { Tokyo, TokyoLight } from "./Tokyo";
import { Track, TrackLight } from "./Track";

/** `Place` é o que se vê; `Reflected` é o que a lataria e os vidros refletem. */
const PLACES: Record<StageId, { Place: ComponentType; Reflected: ComponentType }> = {
  garage: { Place: Garage, Reflected: GarageLight },
  track: { Place: Track, Reflected: TrackLight },
  meet: { Place: Meet, Reflected: MeetLight },
  tokyo: { Place: Tokyo, Reflected: TokyoLight },
};

/** O cenário inteiro: lugar, luzes, reflexos, névoa e a revelação da imagem. */
export function Stage({ id, still, size }: { id: StageId; still: boolean; size: CarSpec["size"] }) {
  const look = STAGES[id];
  const { Place, Reflected } = PLACES[id];
  return (
    <>
      <color key={`sky ${id}`} attach="background" args={[look.sky]} />
      <fog key={`fog ${id}`} attach="fog" args={[look.haze, 14, 38]} />
      <Lights look={look} />
      <Environment key={id} resolution={256} frames={1}>
        <color attach="background" args={[look.sky]} />
        <Reflected />
      </Environment>
      <Place key={`place ${id}`} />
      <Develop look={look} still={still} size={size} />
    </>
  );
}

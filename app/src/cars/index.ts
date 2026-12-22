import { GTR } from "./gtr";
import { R34 } from "./r34";
import { Z33 } from "./z33";
import type { CarId, CarSpec } from "./types";

export type { CarId, CarSpec };
/** Na ordem da escolha. O primeiro é o que abre sem link. */
export const CARS: CarSpec[] = [GTR, R34, Z33];

/** Carro de uma montagem. Sem indicação é o GT-R, como nos links antigos. */
export const carOf = (build: { car?: CarId }): CarSpec => CARS.find((c) => c.id === build.car) ?? GTR;
/** O carro de fábrica. */
export const factory = (car: CarSpec): { car?: CarId } => (car.id === GTR.id ? {} : { car: car.id });

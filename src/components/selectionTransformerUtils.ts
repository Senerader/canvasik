import type Konva from 'konva';

export function findKonvaNodeById(stage: Pick<Konva.Stage, 'findOne'>, id: string): Konva.Node | undefined {
  return stage.findOne((node: Konva.Node) => node.id() === id);
}

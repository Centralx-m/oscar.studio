
import type {
  MixerRoutingConnection,
} from "./mixer-types";

export class MixerRoutingGraph {
  private readonly nodes = new Set<string>();

  private readonly edges =
    new Map<string, Set<string>>();

  addNode(id: string): void {
    if (!id.trim()) {
      throw new Error("Routing node ID is required.");
    }

    this.nodes.add(id);

    if (!this.edges.has(id)) {
      this.edges.set(id, new Set());
    }
  }

  removeNode(id: string): void {
    this.nodes.delete(id);
    this.edges.delete(id);

    for (const targets of this.edges.values()) {
      targets.delete(id);
    }
  }

  connect(sourceId: string, targetId: string): void {
    this.assertNode(sourceId);
    this.assertNode(targetId);

    if (sourceId === targetId) {
      throw new Error("A node cannot route to itself.");
    }

    if (this.hasPath(targetId, sourceId)) {
      throw new Error("Routing connection would create a cycle.");
    }

    this.edges.get(sourceId)!.add(targetId);
  }

  disconnect(sourceId: string, targetId: string): void {
    this.edges.get(sourceId)?.delete(targetId);
  }

  getTargets(sourceId: string): string[] {
    this.assertNode(sourceId);

    return [...this.edges.get(sourceId)!];
  }

  getConnections(): MixerRoutingConnection[] {
    const result: MixerRoutingConnection[] = [];

    for (const [sourceId, targets] of this.edges) {
      for (const targetId of targets) {
        result.push({ sourceId, targetId });
      }
    }

    return result;
  }

  hasPath(from: string, to: string): boolean {
    const visited = new Set<string>();
    const stack = [from];

    while (stack.length > 0) {
      const current = stack.pop()!;

      if (current === to) return true;
      if (visited.has(current)) continue;

      visited.add(current);

      for (const next of this.edges.get(current) ?? []) {
        stack.push(next);
      }
    }

    return false;
  }

  clear(): void {
    this.nodes.clear();
    this.edges.clear();
  }

  private assertNode(id: string): void {
    if (!this.nodes.has(id)) {
      throw new Error(`Routing node "${id}" does not exist.`);
    }
  }
}

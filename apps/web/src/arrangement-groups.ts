// apps/web/src/arrangement-groups.ts //

import type {
  ArrangementClip,
  GroupId,
} from "./arrangement-types";

export interface ArrangementGroup {
  id: GroupId;
  name: string;
  clipIds: string[];
  collapsed: boolean;
  color?: string;
}

export class ArrangementGroups {
  private groups = new Map<GroupId, ArrangementGroup>();

  create(
    id: GroupId,
    name: string,
    clipIds: string[],
    color?: string,
  ): ArrangementGroup {
    if (!id.trim() || !name.trim()) {
      throw new Error("Group ID and name are required");
    }

    if (this.groups.has(id)) {
      throw new Error(`Group already exists: ${id}`);
    }

    const uniqueIds = [...new Set(clipIds)];

    const group: ArrangementGroup = {
      id,
      name: name.trim(),
      clipIds: uniqueIds,
      collapsed: false,
      color,
    };

    this.groups.set(id, group);
    return { ...group, clipIds: [...group.clipIds] };
  }

  addClip(groupId: GroupId, clipId: string): void {
    const group = this.requireGroup(groupId);

    if (!group.clipIds.includes(clipId)) {
      group.clipIds.push(clipId);
    }
  }

  removeClip(groupId: GroupId, clipId: string): void {
    const group = this.requireGroup(groupId);

    group.clipIds = group.clipIds.filter((id) => id !== clipId);
  }

  setCollapsed(groupId: GroupId, collapsed: boolean): void {
    this.requireGroup(groupId).collapsed = collapsed;
  }

  rename(groupId: GroupId, name: string): void {
    const normalized = name.trim();
    if (!normalized) throw new Error("Group name cannot be empty");

    this.requireGroup(groupId).name = normalized;
  }

  delete(groupId: GroupId): void {
    this.groups.delete(groupId);
  }

  get(groupId: GroupId): ArrangementGroup | undefined {
    const group = this.groups.get(groupId);

    return group
      ? { ...group, clipIds: [...group.clipIds] }
      : undefined;
  }

  getAll(): ArrangementGroup[] {
    return [...this.groups.values()].map((group) => ({
      ...group,
      clipIds: [...group.clipIds],
    }));
  }

  getClips(
    groupId: GroupId,
    clips: ArrangementClip[],
  ): ArrangementClip[] {
    const group = this.requireGroup(groupId);
    const ids = new Set(group.clipIds);

    return clips
      .filter((clip) => ids.has(clip.id))
      .map((clip) => ({ ...clip }));
  }

  private requireGroup(groupId: GroupId): ArrangementGroup {
    const group = this.groups.get(groupId);

    if (!group) {
      throw new Error(`Unknown arrangement group: ${groupId}`);
    }

    return group;
  }
}

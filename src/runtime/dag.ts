export type DAGLayoutOptions = {
  nodes?: Array<{ id: string }>;
  edges?: Array<{ from: string; to: string }>;
  direction?: "vertical" | "horizontal";
  nodeWidth?: number;
  nodeHeight?: number;
  rankGap?: number;
  nodeGap?: number;
  padding?: number;
};

export type DAGLayoutNode = {
  id: string;
  x: number;
  y: number;
  rank: number;
  order: number;
};

export type DAGLayoutEdge = {
  from: string;
  to: string;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  isBackEdge: boolean;
};

export type DAGLayoutRank = {
  rank: number;
  x: number;
  y: number;
  width: number;
  height: number;
  nodeIds: string[];
};

export type DAGLayoutResult = {
  nodes: DAGLayoutNode[];
  edges: DAGLayoutEdge[];
  ranks: DAGLayoutRank[];
  direction: "vertical" | "horizontal";
  width: number;
  height: number;
};

function edgeKey(from: string, to: string): string {
  return `${from}\0${to}`;
}

export function countEdgeCrossings(
  rankGroups: ReadonlyMap<number, readonly string[]>,
  edges: ReadonlyArray<{ from: string; to: string }>,
  rank: ReadonlyMap<string, number>,
): number {
  const order = new Map<string, number>();
  for (const ids of rankGroups.values()) {
    ids.forEach((id, index) => order.set(id, index));
  }
  const grouped = new Map<string, Array<{ low: number; high: number }>>();
  for (const edge of edges) {
    const fromRank = rank.get(edge.from);
    const toRank = rank.get(edge.to);
    if (fromRank == null || toRank == null || fromRank === toRank) continue;
    const lowRank = Math.min(fromRank, toRank);
    const highRank = Math.max(fromRank, toRank);
    const fromIsLow = fromRank < toRank;
    const low = order.get(fromIsLow ? edge.from : edge.to);
    const high = order.get(fromIsLow ? edge.to : edge.from);
    if (low == null || high == null) continue;
    const key = `${lowRank}:${highRank}`;
    const list = grouped.get(key) ?? [];
    list.push({ low, high });
    grouped.set(key, list);
  }
  let crossings = 0;
  for (const list of grouped.values()) {
    for (let i = 0; i < list.length; i += 1) {
      for (let j = i + 1; j < list.length; j += 1) {
        const left = list[i];
        const right = list[j];
        if (!left || !right) continue;
        if ((left.low - right.low) * (left.high - right.high) < 0) crossings += 1;
      }
    }
  }
  return crossings;
}

export function computeDAGLayout(options: DAGLayoutOptions = {}): DAGLayoutResult {
  const direction = options.direction ?? "vertical";
  const nodeWidth = options.nodeWidth ?? 160;
  const nodeHeight = options.nodeHeight ?? 40;
  const rankGap = options.rankGap ?? 64;
  const nodeGap = options.nodeGap ?? 48;
  const padding = options.padding ?? 24;

  const seen = new Set<string>();
  const nodeIds: string[] = [];
  const addNode = (id: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    nodeIds.push(id);
  };
  for (const node of options.nodes ?? []) addNode(node.id);
  const rawEdges = options.edges ?? [];
  for (const edge of rawEdges) {
    addNode(edge.from);
    addNode(edge.to);
  }

  const outgoing = new Map<string, string[]>();
  for (const id of nodeIds) outgoing.set(id, []);
  for (const edge of rawEdges) outgoing.get(edge.from)?.push(edge.to);

  const back = new Set<string>();
  const color = new Map<string, 0 | 1 | 2>();
  for (const id of nodeIds) color.set(id, 0);
  const visit = (id: string) => {
    color.set(id, 1);
    for (const next of outgoing.get(id) ?? []) {
      const state = color.get(next) ?? 0;
      if (state === 1) back.add(edgeKey(id, next));
      else if (state === 0) visit(next);
    }
    color.set(id, 2);
  };
  for (const id of nodeIds) {
    if (color.get(id) === 0) visit(id);
  }

  const forward = rawEdges.filter((edge) => !back.has(edgeKey(edge.from, edge.to)));
  const rankOf = new Map<string, number>();
  const indegree = new Map<string, number>();
  const forwardOut = new Map<string, string[]>();
  for (const id of nodeIds) {
    indegree.set(id, 0);
    forwardOut.set(id, []);
  }
  for (const edge of forward) {
    forwardOut.get(edge.from)?.push(edge.to);
    indegree.set(edge.to, (indegree.get(edge.to) ?? 0) + 1);
  }
  const queue: string[] = [];
  for (const id of nodeIds) {
    if ((indegree.get(id) ?? 0) === 0) {
      rankOf.set(id, 0);
      queue.push(id);
    }
  }
  while (queue.length > 0) {
    const id = queue.shift();
    if (!id) break;
    const rank = rankOf.get(id) ?? 0;
    for (const next of forwardOut.get(id) ?? []) {
      rankOf.set(next, Math.max(rankOf.get(next) ?? 0, rank + 1));
      indegree.set(next, (indegree.get(next) ?? 1) - 1);
      if (indegree.get(next) === 0) queue.push(next);
    }
  }
  for (const id of nodeIds) {
    if (!rankOf.has(id)) rankOf.set(id, 0);
  }

  const groups = new Map<number, string[]>();
  for (const id of nodeIds) {
    const rank = rankOf.get(id) ?? 0;
    const list = groups.get(rank) ?? [];
    list.push(id);
    groups.set(rank, list);
  }
  const rankNumbers = [...groups.keys()].sort((a, b) => a - b);
  const predecessors = new Map<string, string[]>();
  const successors = new Map<string, string[]>();
  for (const id of nodeIds) {
    predecessors.set(id, []);
    successors.set(id, []);
  }
  for (const edge of forward) {
    successors.get(edge.from)?.push(edge.to);
    predecessors.get(edge.to)?.push(edge.from);
  }

  const indexOf = () => {
    const order = new Map<string, number>();
    for (const ids of groups.values()) ids.forEach((id, index) => order.set(id, index));
    return order;
  };
  const sortRank = (rank: number, neighbors: Map<string, string[]>) => {
    const ids = groups.get(rank);
    if (!ids) return;
    const order = indexOf();
    const scored = ids.map((id) => {
      const adjacent = (neighbors.get(id) ?? [])
        .map((neighbor) => order.get(neighbor))
        .filter((value): value is number => value != null);
      const score =
        adjacent.length > 0 ? adjacent.reduce((sum, value) => sum + value, 0) / adjacent.length : (order.get(id) ?? 0);
      return { id, score, tie: order.get(id) ?? 0 };
    });
    scored.sort((a, b) => a.score - b.score || a.tie - b.tie);
    groups.set(
      rank,
      scored.map((item) => item.id),
    );
  };
  for (let pass = 0; pass < 4; pass += 1) {
    for (const rank of rankNumbers) {
      if (rank === rankNumbers[0]) continue;
      sortRank(rank, predecessors);
    }
    for (const rank of [...rankNumbers].reverse()) {
      if (rank === rankNumbers[rankNumbers.length - 1]) continue;
      sortRank(rank, successors);
    }
  }

  const crossSize = direction === "vertical" ? nodeWidth : nodeHeight;
  const alongSize = direction === "vertical" ? nodeHeight : nodeWidth;
  const spanFor = (count: number) => (count <= 0 ? 0 : count * crossSize + Math.max(0, count - 1) * nodeGap);
  const maxSpan = Math.max(crossSize, ...rankNumbers.map((rank) => spanFor(groups.get(rank)?.length ?? 0)));
  const rankCount = Math.max(rankNumbers.length, 1);
  const alongExtent = rankCount * alongSize + Math.max(0, rankCount - 1) * rankGap;
  const width = padding * 2 + (direction === "vertical" ? maxSpan : alongExtent);
  const height = padding * 2 + (direction === "vertical" ? alongExtent : maxSpan);

  const nodes: DAGLayoutNode[] = [];
  const byId = new Map<string, DAGLayoutNode>();
  rankNumbers.forEach((rank, rankIndex) => {
    const ids = groups.get(rank) ?? [];
    const span = spanFor(ids.length);
    const start = (maxSpan - span) / 2;
    ids.forEach((id, order) => {
      const cross = start + order * (crossSize + nodeGap);
      const along = rankIndex * (alongSize + rankGap);
      const node: DAGLayoutNode = {
        id,
        rank,
        order,
        x: padding + (direction === "vertical" ? cross : along),
        y: padding + (direction === "vertical" ? along : cross),
      };
      nodes.push(node);
      byId.set(id, node);
    });
  });

  const edges: DAGLayoutEdge[] = rawEdges.map((edge) => {
    const source = byId.get(edge.from);
    const target = byId.get(edge.to);
    const sourceX = source ? source.x + (direction === "vertical" ? nodeWidth / 2 : nodeWidth) : padding;
    const sourceY = source ? source.y + (direction === "vertical" ? nodeHeight : nodeHeight / 2) : padding;
    const targetX = target ? target.x + (direction === "vertical" ? nodeWidth / 2 : 0) : padding;
    const targetY = target ? target.y + (direction === "vertical" ? 0 : nodeHeight / 2) : padding;
    return {
      from: edge.from,
      to: edge.to,
      sourceX,
      sourceY,
      targetX,
      targetY,
      isBackEdge: back.has(edgeKey(edge.from, edge.to)),
    };
  });

  const ranks: DAGLayoutRank[] = rankNumbers.map((rank) => {
    const ids = groups.get(rank) ?? [];
    const placed = ids.map((id) => byId.get(id)).filter((node): node is DAGLayoutNode => node != null);
    const minX = Math.min(...placed.map((node) => node.x));
    const minY = Math.min(...placed.map((node) => node.y));
    const maxX = Math.max(...placed.map((node) => node.x + nodeWidth));
    const maxY = Math.max(...placed.map((node) => node.y + nodeHeight));
    return {
      rank,
      x: minX,
      y: minY,
      width: maxX - minX,
      height: maxY - minY,
      nodeIds: ids,
    };
  });

  if (nodeIds.length === 0) {
    return { nodes: [], edges: [], ranks: [], direction, width: padding * 2, height: padding * 2 };
  }

  return { nodes, edges, ranks, direction, width, height };
}

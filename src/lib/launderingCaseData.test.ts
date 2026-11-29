import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DOC_SEGMENTS,
  ENTITY_GROUPS,
  LAUNDERING_GRAPH_NODES,
  LAUNDERING_GRAPH_EDGES,
  MONEY_TRAIL_PRESETS,
  computeNodeDegrees,
  getDenseNodeIds,
  filterLaunderingGraph,
  traceConnectedSubgraph,
} from './launderingCaseData';

test('case graph contains more than 10 nodes across at least 3 distinct groups', () => {
  assert.ok(LAUNDERING_GRAPH_NODES.length > 10, `Expected > 10 nodes, got ${LAUNDERING_GRAPH_NODES.length}`);
  assert.ok(ENTITY_GROUPS.length >= 3, `Expected >= 3 groups, got ${ENTITY_GROUPS.length}`);

  const usedGroups = new Set(LAUNDERING_GRAPH_NODES.map((n) => n.groupId));
  assert.ok(usedGroups.size >= 3, `Expected >= 3 active groups, got ${usedGroups.size}`);
});

test('case graph contains at least 3 dense hub nodes (degree >= 4)', () => {
  const denseIds = getDenseNodeIds(LAUNDERING_GRAPH_NODES, LAUNDERING_GRAPH_EDGES, 4);
  assert.ok(denseIds.length >= 3, `Expected >= 3 dense nodes (degree >= 4), got ${denseIds.length}`);

  const degrees = computeNodeDegrees(LAUNDERING_GRAPH_NODES, LAUNDERING_GRAPH_EDGES);
  for (const id of denseIds) {
    assert.ok(degrees[id] >= 4, `Dense node ${id} should have degree >= 4`);
  }
});

test('all nodes, edges, and presets link to valid document segments', () => {
  const validSegments = new Set(DOC_SEGMENTS.map((s) => s.id));

  for (const node of LAUNDERING_GRAPH_NODES) {
    assert.ok(node.docSegmentIds.length > 0, `Node ${node.id} must link to at least one doc segment`);
    for (const segId of node.docSegmentIds) {
      assert.ok(validSegments.has(segId), `Node ${node.id} references unknown segment ${segId}`);
    }
  }

  for (const edge of LAUNDERING_GRAPH_EDGES) {
    assert.ok(edge.docSegmentIds.length > 0, `Edge ${edge.id} must link to at least one doc segment`);
    for (const segId of edge.docSegmentIds) {
      assert.ok(validSegments.has(segId), `Edge ${edge.id} references unknown segment ${segId}`);
    }
  }

  for (const preset of MONEY_TRAIL_PRESETS) {
    for (const segId of preset.docSegmentIds) {
      assert.ok(validSegments.has(segId), `Preset ${preset.id} references unknown segment ${segId}`);
    }
  }
});

test('filterLaunderingGraph filters accurately by group, denseOnly, relationType, and searchQuery', () => {
  const groupRes = filterLaunderingGraph(LAUNDERING_GRAPH_NODES, LAUNDERING_GRAPH_EDGES, {
    groupId: 'group_mule',
  });
  assert.ok(groupRes.nodes.length >= 3);
  assert.ok(groupRes.nodes.every((n) => n.groupId === 'group_mule'));

  const denseRes = filterLaunderingGraph(LAUNDERING_GRAPH_NODES, LAUNDERING_GRAPH_EDGES, {
    denseOnly: true,
  });
  assert.ok(denseRes.nodes.length >= 3);

  const searchRes = filterLaunderingGraph(LAUNDERING_GRAPH_NODES, LAUNDERING_GRAPH_EDGES, {
    searchQuery: 'Porsche',
  });
  assert.ok(searchRes.nodes.some((n) => n.id === 'node_asset_car'));

  const plateRes = filterLaunderingGraph(LAUNDERING_GRAPH_NODES, LAUNDERING_GRAPH_EDGES, {
    searchQuery: 'ขก 9999',
  });
  assert.equal(plateRes.nodes.length, 1);
  assert.equal(plateRes.nodes[0].id, 'node_asset_car');

  const edgeTypeRes = filterLaunderingGraph(LAUNDERING_GRAPH_NODES, LAUNDERING_GRAPH_EDGES, {
    relationType: 'money_transfer',
  });
  assert.ok(edgeTypeRes.edges.length > 0);
  assert.ok(edgeTypeRes.edges.every((e) => e.relationType === 'money_transfer'));
});

test('traceConnectedSubgraph collects 1-hop neighbors, edges, and document segments', () => {
  const traced = traceConnectedSubgraph('node_shell_co', LAUNDERING_GRAPH_EDGES);
  assert.ok(traced.nodeIds.includes('node_shell_co'));
  assert.ok(traced.nodeIds.length >= 5);
  assert.ok(traced.edgeIds.length >= 4);
  assert.ok(traced.docSegmentIds.includes('seg-shell'));
});

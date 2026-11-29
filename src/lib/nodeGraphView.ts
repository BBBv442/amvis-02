import {
  DOC_SEGMENTS,
  ENTITY_GROUPS,
  LAUNDERING_GRAPH_EDGES,
  LAUNDERING_GRAPH_NODES,
  MONEY_TRAIL_PRESETS,
  computeNodeDegrees,
  filterLaunderingGraph,
  traceConnectedSubgraph,
  type EdgeRelationType,
  type EntityGroupId,
  type GraphFilterCriteria,
  type LaunderingEdge,
  type LaunderingNode,
  type NodeCategory,
} from './launderingCaseData';

export interface NodeGraphCallbacks {
  onHighlightDocSegments: (segmentIds: string[], sourceLabel: string) => void;
  onNotify?: (msg: string, title?: string) => void;
}

const RELATION_META: Record<
  EdgeRelationType,
  { label: string; color: string; markerId: string; dashed?: boolean }
> = {
  money_transfer: { label: 'โอนเงิน / ยักย้าย', color: '#059669', markerId: 'ng-arrow-emerald' },
  nominee_control: { label: 'สั่งการ / นอมินี', color: '#2563eb', markerId: 'ng-arrow-blue', dashed: true },
  asset_acquisition: { label: 'แปลงสภาพ / ยึดทรัพย์', color: '#d97706', markerId: 'ng-arrow-amber' },
};

const CATEGORY_ICON: Record<NodeCategory, string> = {
  person: '👤',
  account: '🏦',
  company: '🏢',
  asset: '💎',
};

export class LaunderingNodeGraphController {
  private rootEl: HTMLElement;
  private callbacks: NodeGraphCallbacks;

  // Mutable node positions for interactive dragging
  private nodes: LaunderingNode[] = LAUNDERING_GRAPH_NODES.map((n) => ({ ...n }));
  private edges: LaunderingEdge[] = LAUNDERING_GRAPH_EDGES.map((e) => ({ ...e }));

  private criteria: GraphFilterCriteria = {
    searchQuery: '',
    groupId: 'all',
    category: 'all',
    relationType: 'all',
    denseOnly: false,
    minDenseDegree: 4,
  };

  private selectedNodeId: string | null = null;
  private selectedEdgeId: string | null = null;
  private activePresetId: string | null = null;
  private highlightedNodeIds = new Set<string>();
  private highlightedEdgeIds = new Set<string>();

  // Pan & Zoom state
  private zoom = 1;
  private panX = 0;
  private panY = 0;
  private isPanning = false;
  private panStartX = 0;
  private panStartY = 0;

  // Dragging node state
  private draggingNodeId: string | null = null;
  private dragMoved = false;
  private dragStartSvgX = 0;
  private dragStartSvgY = 0;
  private dragNodeOrigX = 0;
  private dragNodeOrigY = 0;

  private svgEl: SVGSVGElement | null = null;

  constructor(rootEl: HTMLElement, callbacks: NodeGraphCallbacks) {
    this.rootEl = rootEl;
    this.callbacks = callbacks;
    this.renderShell();
    this.updateGraph();
  }

  private renderShell(): void {
    const groupOptions = ENTITY_GROUPS.map(
      (g) => `<option value="${g.id}">${g.name}</option>`
    ).join('');

    const presetButtons = MONEY_TRAIL_PRESETS.map(
      (p) => `
      <button type="button" data-preset-id="${p.id}" class="ng-preset-btn px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 text-[11px] font-medium transition whitespace-nowrap">
        ${p.label}
      </button>
    `
    ).join('');

    this.rootEl.innerHTML = `
      <div class="space-y-3">
        <!-- Summary Metrics Strip -->
        <div class="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-xs">
          <div class="flex flex-wrap items-center gap-3 sm:gap-4 tabular-nums">
            <div><span class="text-slate-500">โหนดเครือข่าย:</span> <strong id="ng-stat-nodes" class="text-slate-900 font-mono">14 / 14</strong></div>
            <div><span class="text-slate-500">Dense Hubs (≥4 เส้น):</span> <strong id="ng-stat-dense" class="text-rose-700 font-mono">6 โหนด</strong></div>
            <div><span class="text-slate-500">กลุ่ม:</span> <strong id="ng-stat-groups" class="text-emerald-700 font-mono">4 / 4 กลุ่ม</strong></div>
            <div><span class="text-slate-500">เส้นทาง:</span> <strong id="ng-stat-edges" class="text-blue-700 font-mono">22 เส้น</strong></div>
          </div>
          <div class="flex items-center gap-1.5">
            <button type="button" id="ng-reset-all" class="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11px] font-medium whitespace-nowrap">
              <i class="fa-solid fa-rotate-left mr-1"></i> รีเซ็ตทั้งหมด
            </button>
          </div>
        </div>

        <!-- Filter & Search Controls -->
        <div class="bg-slate-50/80 border border-slate-200 rounded-xl p-2.5 space-y-2 text-xs">
          <div class="flex flex-wrap items-center gap-2">
            <div class="relative flex-[1.3] min-w-[175px]">
              <label for="ng-search-input" class="sr-only">ค้นหาบุคคล บัญชี หรือทรัพย์สินในกราฟ</label>
              <i class="fa-solid fa-magnifying-glass text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 text-[11px]"></i>
              <input id="ng-search-input" type="text" placeholder="ค้นหาชื่อ, บัญชี, รถหรู, โฉนด..." class="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-2.5 py-1.5 text-xs text-slate-800 focus:border-emerald-500 outline-none" />
            </div>

            <div class="flex-1 min-w-[140px]">
              <label for="ng-group-filter" class="sr-only">กรองตามกลุ่มบุคคลและทรัพย์สิน</label>
              <select id="ng-group-filter" class="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500">
                <option value="all">ทุกกลุ่มเครือข่าย (4)</option>
                ${groupOptions}
              </select>
            </div>

            <div class="flex-1 min-w-[145px]">
              <label for="ng-relation-filter" class="sr-only">กรองตามประเภทเส้นทาง</label>
              <select id="ng-relation-filter" class="w-full bg-white border border-slate-200 rounded-lg px-2 py-1.5 text-xs text-slate-700 outline-none focus:border-emerald-500">
                <option value="all">ทุกความสัมพันธ์</option>
                <option value="money_transfer">โอนเงิน / ยักย้าย (สีเขียว)</option>
                <option value="nominee_control">สั่งการ / นอมินี (สีน้ำเงิน)</option>
                <option value="asset_acquisition">แปลงสภาพ / ยึดทรัพย์ (สีส้ม)</option>
              </select>
            </div>

            <div class="shrink-0">
              <button type="button" id="ng-dense-toggle" aria-pressed="false" class="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-slate-700 font-medium text-xs transition flex items-center justify-center gap-1.5 whitespace-nowrap">
                <i class="fa-solid fa-circle-nodes text-rose-600"></i>
                <span>เฉพาะ Dense Hubs</span>
              </button>
            </div>
          </div>

          <!-- Preset Money Trail Buttons -->
          <div class="flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-slate-200/70">
            <span class="text-[11px] font-semibold text-slate-500 mr-1">วิเคราะห์เส้นทางด่วน:</span>
            ${presetButtons}
          </div>
        </div>

        <!-- Legend & Canvas Card (Legend outside SVG so it never overlaps nodes or zoom controls) -->
        <div class="border border-slate-200 rounded-xl overflow-hidden bg-slate-50">
          <div class="flex flex-wrap items-center justify-between gap-2 bg-white border-b border-slate-200 px-3 py-1.5 text-[11px] text-slate-600">
            <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span class="font-semibold text-slate-800">กลุ่ม:</span>
              ${ENTITY_GROUPS.map(
                (g) => `<span class="inline-flex items-center gap-1 whitespace-nowrap"><span class="w-2.5 h-2.5 rounded-full inline-block shrink-0" style="background:${g.color}"></span>${g.shortName}</span>`
              ).join('')}
              <span class="inline-flex items-center gap-1 font-semibold text-rose-700 whitespace-nowrap"><span class="w-3 h-3 rounded-full border-2 border-rose-600 inline-block shrink-0"></span> Dense Hub (≥4)</span>
            </div>
          </div>

          <div class="relative bg-slate-50" style="height: 410px;">
            <!-- Zoom Controls Top-Right -->
            <div class="absolute top-2.5 right-2.5 z-10 flex items-center gap-1 bg-white/95 border border-slate-200 rounded-lg p-1 shadow-xs">
              <button type="button" id="ng-zoom-in" aria-label="ขยาย Node Graph" class="w-7 h-7 rounded hover:bg-slate-100 text-slate-700 flex items-center justify-center text-xs"><i class="fa-solid fa-plus"></i></button>
              <button type="button" id="ng-zoom-out" aria-label="ย่อ Node Graph" class="w-7 h-7 rounded hover:bg-slate-100 text-slate-700 flex items-center justify-center text-xs"><i class="fa-solid fa-minus"></i></button>
              <button type="button" id="ng-zoom-reset" aria-label="รีเซ็ตมุมมองกราฟ" class="px-2 h-7 rounded hover:bg-slate-100 text-slate-700 text-[11px] font-medium whitespace-nowrap">พอดีจอ</button>
            </div>

            <!-- Interactive SVG Surface -->
            <svg id="ng-svg-canvas" data-testid="laundering-node-graph-svg" viewBox="0 0 900 640" class="w-full h-full select-none cursor-grab touch-none">
              <defs>
                <pattern id="ng-grid-bg" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#e2e8f0" stroke-width="0.8"/>
                </pattern>
                <marker id="ng-arrow-emerald" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#059669" />
                </marker>
                <marker id="ng-arrow-blue" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb" />
                </marker>
                <marker id="ng-arrow-amber" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="#d97706" />
                </marker>
              </defs>
              <rect width="100%" height="100%" fill="url(#ng-grid-bg)" />
              <g id="ng-viewport-layer"></g>
            </svg>

            <div class="absolute bottom-2 left-2.5 right-2.5 sm:right-auto text-[10px] text-slate-500 bg-white/95 px-2.5 py-1 rounded border border-slate-200/80 pointer-events-none truncate">
              คลิกโหนด/เส้นทางเพื่อซิงค์กับเอกสาร · ลากโหนดจัดผัง · ลากพื้นหลังเพื่อ Pan
            </div>
          </div>
        </div>

        <!-- Inspector & Document Link Card -->
        <div id="ng-inspector-card" class="bg-white border border-slate-200 rounded-xl p-3.5 text-xs space-y-2">
          <div class="flex items-center justify-between text-slate-500">
            <span class="font-heading font-semibold text-slate-800 flex items-center gap-1.5">
              <i class="fa-solid fa-link text-emerald-600"></i> ข้อมูลเจาะลึกและการเชื่อมโยงเอกสารต้นฉบับ
            </span>
            <span>คลิกที่โหนดหรือเส้นเชื่อมบนกราฟ</span>
          </div>
          <p class="text-slate-600 leading-relaxed">เลือกโหนดผู้ต้องสงสัย บัญชีม้า นิติบุคคล ทรัพย์สิน หรือเส้นทางโอนเงิน เพื่อดูรายละเอียดความเชื่อมโยงและเลื่อนไปยังข้อเท็จจริงที่ปรากฏในเอกสารคำสั่ง ย. 842/2567 ด้านซ้ายโดยอัตโนมัติ</p>
        </div>
      </div>
    `;

    this.svgEl = this.rootEl.querySelector('#ng-svg-canvas');
    this.bindControls();
  }

  private bindControls(): void {
    const searchInput = this.rootEl.querySelector('#ng-search-input') as HTMLInputElement;
    const groupSelect = this.rootEl.querySelector('#ng-group-filter') as HTMLSelectElement;
    const relationSelect = this.rootEl.querySelector('#ng-relation-filter') as HTMLSelectElement;
    const denseBtn = this.rootEl.querySelector('#ng-dense-toggle') as HTMLButtonElement;
    const resetAllBtn = this.rootEl.querySelector('#ng-reset-all') as HTMLButtonElement;

    searchInput?.addEventListener('input', () => {
      this.criteria.searchQuery = searchInput.value;
      this.clearSelection(false);
      this.updateGraph();
    });

    groupSelect?.addEventListener('change', () => {
      this.criteria.groupId = groupSelect.value as EntityGroupId | 'all';
      this.clearSelection(false);
      this.updateGraph();
    });

    relationSelect?.addEventListener('change', () => {
      this.criteria.relationType = relationSelect.value as EdgeRelationType | 'all';
      this.clearSelection(false);
      this.updateGraph();
    });

    denseBtn?.addEventListener('click', () => {
      this.criteria.denseOnly = !this.criteria.denseOnly;
      denseBtn.setAttribute('aria-pressed', String(this.criteria.denseOnly));
      if (this.criteria.denseOnly) {
        denseBtn.className =
          'px-3 py-1.5 rounded-lg border border-rose-300 bg-rose-50 text-rose-800 font-semibold text-xs transition flex items-center justify-center gap-1.5 whitespace-nowrap';
      } else {
        denseBtn.className =
          'px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-slate-700 font-medium text-xs transition flex items-center justify-center gap-1.5 whitespace-nowrap';
      }
      this.clearSelection(false);
      this.updateGraph();
    });

    resetAllBtn?.addEventListener('click', () => {
      this.nodes = LAUNDERING_GRAPH_NODES.map((n) => ({ ...n }));
      this.criteria = {
        searchQuery: '',
        groupId: 'all',
        category: 'all',
        relationType: 'all',
        denseOnly: false,
        minDenseDegree: 4,
      };
      if (searchInput) searchInput.value = '';
      if (groupSelect) groupSelect.value = 'all';
      if (relationSelect) relationSelect.value = 'all';
      if (denseBtn) {
        denseBtn.setAttribute('aria-pressed', 'false');
        denseBtn.className =
          'px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-slate-700 font-medium text-xs transition flex items-center justify-center gap-1.5 whitespace-nowrap';
      }
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
      this.clearSelection(true);
      this.updateGraph();
      this.callbacks.onNotify?.('รีเซ็ตตัวกรองและตำแหน่ง Node Graph เรียบร้อย');
    });

    // Preset trail buttons
    this.rootEl.querySelectorAll('.ng-preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const presetId = btn.getAttribute('data-preset-id');
        const preset = MONEY_TRAIL_PRESETS.find((p) => p.id === presetId);
        if (!preset) return;

        this.activePresetId = preset.id;
        this.selectedNodeId = null;
        this.selectedEdgeId = null;
        this.highlightedNodeIds = new Set(preset.nodeIds);
        this.highlightedEdgeIds = new Set(preset.edgeIds);

        this.rootEl.querySelectorAll('.ng-preset-btn').forEach((b) => {
          const isMatch = b.getAttribute('data-preset-id') === presetId;
          b.className = isMatch
            ? 'ng-preset-btn px-2.5 py-1 rounded-lg border border-emerald-500 bg-emerald-600 text-white text-[11px] font-semibold transition whitespace-nowrap'
            : 'ng-preset-btn px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 text-[11px] font-medium transition whitespace-nowrap';
        });

        this.updateGraph();
        this.renderPresetInspector(preset.label, preset.description, preset.docSegmentIds);
        this.callbacks.onHighlightDocSegments(preset.docSegmentIds, preset.label);
      });
    });

    // Zoom controls
    this.rootEl.querySelector('#ng-zoom-in')?.addEventListener('click', () => {
      this.zoom = Math.min(1.8, this.zoom + 0.15);
      this.applyViewportTransform();
    });
    this.rootEl.querySelector('#ng-zoom-out')?.addEventListener('click', () => {
      this.zoom = Math.max(0.65, this.zoom - 0.15);
      this.applyViewportTransform();
    });
    this.rootEl.querySelector('#ng-zoom-reset')?.addEventListener('click', () => {
      this.zoom = 1;
      this.panX = 0;
      this.panY = 0;
      this.applyViewportTransform();
    });

    // Pan & Node Dragging on SVG
    if (this.svgEl) {
      this.svgEl.addEventListener('pointerdown', (e) => {
        const nodeTarget = (e.target as Element).closest('[data-node-id]');
        if (nodeTarget) {
          const nodeId = nodeTarget.getAttribute('data-node-id')!;
          const node = this.nodes.find((n) => n.id === nodeId);
          if (!node) return;
          this.draggingNodeId = nodeId;
          this.dragMoved = false;
          const pt = this.clientToSvgCoords(e.clientX, e.clientY);
          this.dragStartSvgX = pt.x;
          this.dragStartSvgY = pt.y;
          this.dragNodeOrigX = node.x;
          this.dragNodeOrigY = node.y;
          this.svgEl!.setPointerCapture(e.pointerId);
          return;
        }

        const edgeTarget = (e.target as Element).closest('[data-edge-id]');
        if (edgeTarget) return;

        // Background pan
        this.isPanning = true;
        this.panStartX = e.clientX;
        this.panStartY = e.clientY;
        this.svgEl!.style.cursor = 'grabbing';
      });

      window.addEventListener('pointermove', (e) => {
        if (this.draggingNodeId) {
          const pt = this.clientToSvgCoords(e.clientX, e.clientY);
          const dx = pt.x - this.dragStartSvgX;
          const dy = pt.y - this.dragStartSvgY;
          if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
            this.dragMoved = true;
          }
          const node = this.nodes.find((n) => n.id === this.draggingNodeId);
          if (node) {
            node.x = Math.max(65, Math.min(835, this.dragNodeOrigX + dx));
            node.y = Math.max(55, Math.min(585, this.dragNodeOrigY + dy));
            this.updateGraph();
          }
        } else if (this.isPanning) {
          const dx = e.clientX - this.panStartX;
          const dy = e.clientY - this.panStartY;
          this.panStartX = e.clientX;
          this.panStartY = e.clientY;
          this.panX += dx;
          this.panY += dy;
          this.applyViewportTransform();
        }
      });

      window.addEventListener('pointerup', () => {
        if (this.draggingNodeId) {
          const clickedId = this.draggingNodeId;
          const wasDrag = this.dragMoved;
          this.draggingNodeId = null;
          if (!wasDrag) {
            this.selectNode(clickedId);
          }
        }
        if (this.isPanning) {
          this.isPanning = false;
          if (this.svgEl) this.svgEl.style.cursor = 'grab';
        }
      });
    }
  }

  private clientToSvgCoords(clientX: number, clientY: number): { x: number; y: number } {
    if (!this.svgEl) return { x: 0, y: 0 };
    const rect = this.svgEl.getBoundingClientRect();
    const scaleX = 900 / Math.max(rect.width, 1);
    const scaleY = 640 / Math.max(rect.height, 1);
    const svgX = (clientX - rect.left) * scaleX;
    const svgY = (clientY - rect.top) * scaleY;
    return {
      x: (svgX - this.panX) / this.zoom,
      y: (svgY - this.panY) / this.zoom,
    };
  }

  private applyViewportTransform(): void {
    const vp = this.rootEl.querySelector('#ng-viewport-layer');
    if (vp) {
      vp.setAttribute('transform', `translate(${this.panX}, ${this.panY}) scale(${this.zoom})`);
    }
  }

  private clearSelection(notifyDoc: boolean): void {
    this.selectedNodeId = null;
    this.selectedEdgeId = null;
    this.activePresetId = null;
    this.highlightedNodeIds.clear();
    this.highlightedEdgeIds.clear();
    this.rootEl.querySelectorAll('.ng-preset-btn').forEach((b) => {
      b.className =
        'ng-preset-btn px-2.5 py-1 rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-300 text-slate-700 text-[11px] font-medium transition whitespace-nowrap';
    });
    if (notifyDoc) {
      this.callbacks.onHighlightDocSegments([], '');
    }
  }

  public focusNodesFromDocSegment(segmentId: string): void {
    const matchingNodes = this.nodes.filter((n) => n.docSegmentIds.includes(segmentId));
    const matchingEdges = this.edges.filter((e) => e.docSegmentIds.includes(segmentId));
    if (matchingNodes.length === 0 && matchingEdges.length === 0) return;

    this.selectedNodeId = matchingNodes[0]?.id ?? null;
    this.selectedEdgeId = null;
    this.activePresetId = null;
    this.highlightedNodeIds = new Set(matchingNodes.map((n) => n.id));
    this.highlightedEdgeIds = new Set(matchingEdges.map((e) => e.id));

    this.updateGraph();
    const seg = DOC_SEGMENTS.find((s) => s.id === segmentId);
    if (seg) {
      this.renderPresetInspector(
        `อ้างอิงจากเอกสาร: ${seg.clauseLabel} — ${seg.title}`,
        `พบ ${matchingNodes.length} โหนด และ ${matchingEdges.length} เส้นทางความสัมพันธ์ที่ปรากฏในวรรคนี้`,
        [segmentId]
      );
    }
  }

  public selectNode(nodeId: string): void {
    const node = this.nodes.find((n) => n.id === nodeId);
    if (!node) return;

    this.selectedNodeId = nodeId;
    this.selectedEdgeId = null;
    this.activePresetId = null;

    const traced = traceConnectedSubgraph(nodeId, this.edges);
    this.highlightedNodeIds = new Set(traced.nodeIds);
    this.highlightedEdgeIds = new Set(traced.edgeIds);

    const allDocSegs = Array.from(new Set([...node.docSegmentIds, ...traced.docSegmentIds]));
    this.updateGraph();
    this.renderNodeInspector(node, traced.edgeIds.length, allDocSegs);
    this.callbacks.onHighlightDocSegments(allDocSegs, node.label);
  }

  public selectEdge(edgeId: string): void {
    const edge = this.edges.find((e) => e.id === edgeId);
    if (!edge) return;

    this.selectedEdgeId = edgeId;
    this.selectedNodeId = null;
    this.activePresetId = null;
    this.highlightedNodeIds = new Set([edge.source, edge.target]);
    this.highlightedEdgeIds = new Set([edge.id]);

    this.updateGraph();
    this.renderEdgeInspector(edge);
    this.callbacks.onHighlightDocSegments(edge.docSegmentIds, edge.label);
  }

  private renderNodeInspector(node: LaunderingNode, degree: number, docSegIds: string[]): void {
    const card = this.rootEl.querySelector('#ng-inspector-card');
    if (!card) return;
    const group = ENTITY_GROUPS.find((g) => g.id === node.groupId);
    const isDense = degree >= 4;

    const segButtons = docSegIds
      .map((segId) => {
        const seg = DOC_SEGMENTS.find((s) => s.id === segId);
        if (!seg) return '';
        return `
        <button type="button" data-jump-seg="${seg.id}" class="ng-jump-seg-btn px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold transition flex items-center gap-1">
          <i class="fa-solid fa-file-lines text-[10px]"></i> ${seg.clauseLabel}: ${seg.title}
        </button>
      `;
      })
      .join('');

    card.innerHTML = `
      <div class="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2">
        <div>
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-heading font-bold text-sm text-slate-900">${node.label}</span>
            <span class="text-[11px] font-semibold px-2 py-0.5 rounded" style="background:${group?.bgTint}; color:${group?.textTint}; border:1px solid ${group?.borderTint}">${group?.shortName}</span>
            ${
              isDense
                ? `<span class="text-[11px] font-bold px-2 py-0.5 rounded bg-rose-50 text-rose-800 border border-rose-200">Dense Hub · ${degree} เส้นเชื่อม</span>`
                : `<span class="text-[11px] text-slate-500">${degree} เส้นเชื่อม</span>`
            }
          </div>
          <div class="text-slate-600 mt-0.5">${node.role} · มูลค่าเกี่ยวข้อง <strong class="font-mono text-emerald-700">${node.amountLabel}</strong></div>
        </div>
        <button type="button" id="ng-clear-sel" class="text-[11px] text-slate-500 hover:text-slate-800 underline">ล้างการเลือก</button>
      </div>
      <div class="text-slate-700 leading-relaxed">${node.riskNote}</div>
      <div class="pt-1 space-y-1">
        <div class="text-[11px] font-semibold text-slate-500">ข้อความที่ปรากฏในเอกสารต้นฉบับ (คลิกเพื่อเลื่อนไปดูด้านซ้าย):</div>
        <div class="flex flex-wrap gap-1.5">${segButtons}</div>
      </div>
    `;

    this.bindInspectorButtons(card);
  }

  private renderEdgeInspector(edge: LaunderingEdge): void {
    const card = this.rootEl.querySelector('#ng-inspector-card');
    if (!card) return;
    const src = this.nodes.find((n) => n.id === edge.source);
    const tgt = this.nodes.find((n) => n.id === edge.target);
    const meta = RELATION_META[edge.relationType];

    const segButtons = edge.docSegmentIds
      .map((segId) => {
        const seg = DOC_SEGMENTS.find((s) => s.id === segId);
        if (!seg) return '';
        return `
        <button type="button" data-jump-seg="${seg.id}" class="ng-jump-seg-btn px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold transition flex items-center gap-1">
          <i class="fa-solid fa-file-lines text-[10px]"></i> ${seg.clauseLabel}: ${seg.title}
        </button>
      `;
      })
      .join('');

    card.innerHTML = `
      <div class="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2">
        <div>
          <div class="font-heading font-bold text-sm text-slate-900 flex items-center gap-2">
            <span class="w-2.5 h-2.5 rounded-full inline-block" style="background:${meta.color}"></span>
            <span>${edge.label}</span>
            ${edge.amountLabel ? `<span class="font-mono text-emerald-700">${edge.amountLabel}</span>` : ''}
          </div>
          <div class="text-slate-600 mt-0.5">${src?.shortLabel || edge.source} ➔ ${tgt?.shortLabel || edge.target} · ช่องทาง: ${edge.channel} · วันที่: ${edge.dateLabel}</div>
        </div>
        <button type="button" id="ng-clear-sel" class="text-[11px] text-slate-500 hover:text-slate-800 underline">ล้างการเลือก</button>
      </div>
      <div class="pt-1 space-y-1">
        <div class="text-[11px] font-semibold text-slate-500">ข้อความหลักฐานในเอกสารต้นฉบับ:</div>
        <div class="flex flex-wrap gap-1.5">${segButtons}</div>
      </div>
    `;

    this.bindInspectorButtons(card);
  }

  private renderPresetInspector(title: string, desc: string, docSegIds: string[]): void {
    const card = this.rootEl.querySelector('#ng-inspector-card');
    if (!card) return;
    const segButtons = docSegIds
      .map((segId) => {
        const seg = DOC_SEGMENTS.find((s) => s.id === segId);
        if (!seg) return '';
        return `
        <button type="button" data-jump-seg="${seg.id}" class="ng-jump-seg-btn px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-semibold transition flex items-center gap-1">
          <i class="fa-solid fa-file-lines text-[10px]"></i> ${seg.clauseLabel}: ${seg.title}
        </button>
      `;
      })
      .join('');

    card.innerHTML = `
      <div class="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-2">
        <div class="font-heading font-bold text-sm text-emerald-800">${title}</div>
        <button type="button" id="ng-clear-sel" class="text-[11px] text-slate-500 hover:text-slate-800 underline">ล้างการเลือก</button>
      </div>
      <div class="text-slate-700">${desc}</div>
      <div class="flex flex-wrap gap-1.5 pt-1">${segButtons}</div>
    `;
    this.bindInspectorButtons(card);
  }

  private bindInspectorButtons(card: Element): void {
    card.querySelector('#ng-clear-sel')?.addEventListener('click', () => {
      this.clearSelection(true);
      this.updateGraph();
      card.innerHTML = `
        <div class="flex items-center justify-between text-slate-500">
          <span class="font-heading font-semibold text-slate-800 flex items-center gap-1.5">
            <i class="fa-solid fa-link text-emerald-600"></i> ข้อมูลเจาะลึกและการเชื่อมโยงเอกสารต้นฉบับ
          </span>
          <span>คลิกที่โหนดหรือเส้นเชื่อมบนกราฟ</span>
        </div>
        <p class="text-slate-600 leading-relaxed">เลือกโหนดผู้ต้องสงสัย บัญชีม้า นิติบุคคล ทรัพย์สิน หรือเส้นทางโอนเงิน เพื่อดูรายละเอียดความเชื่อมโยงและเลื่อนไปยังข้อเท็จจริงที่ปรากฏในเอกสารคำสั่ง ย. 842/2567 ด้านซ้ายโดยอัตโนมัติ</p>
      `;
    });

    card.querySelectorAll('.ng-jump-seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const segId = btn.getAttribute('data-jump-seg');
        if (segId) {
          this.callbacks.onHighlightDocSegments([segId], btn.textContent?.trim() || '');
        }
      });
    });
  }

  public updateGraph(): void {
    const vp = this.rootEl.querySelector('#ng-viewport-layer');
    if (!vp) return;

    const filtered = filterLaunderingGraph(this.nodes, this.edges, this.criteria);
    const fullDegrees = computeNodeDegrees(this.nodes, this.edges);

    // Update KPI numbers
    const statNodes = this.rootEl.querySelector('#ng-stat-nodes');
    const statDense = this.rootEl.querySelector('#ng-stat-dense');
    const statGroups = this.rootEl.querySelector('#ng-stat-groups');
    const statEdges = this.rootEl.querySelector('#ng-stat-edges');

    if (statNodes) statNodes.textContent = `${filtered.nodes.length} / ${this.nodes.length}`;
    if (statDense) statDense.textContent = `${filtered.denseNodeIds.length} โหนด`;
    if (statGroups) statGroups.textContent = `${filtered.activeGroupIds.length} / ${ENTITY_GROUPS.length} กลุ่ม`;
    if (statEdges) statEdges.textContent = `${filtered.edges.length} เส้น`;

    const hasHighlight = this.highlightedNodeIds.size > 0 || this.highlightedEdgeIds.size > 0;
    const nodeMap = new Map(filtered.nodes.map((n) => [n.id, n]));

    // Empty state inside SVG if filter matches 0 nodes
    if (filtered.nodes.length === 0) {
      vp.innerHTML = `
        <g transform="translate(450, 300)">
          <text text-anchor="middle" fill="#475569" font-size="16" font-weight="600">ไม่พบโหนดที่ตรงกับเงื่อนไขการค้นหา</text>
          <text y="26" text-anchor="middle" fill="#64748b" font-size="12">กรุณาล้างคำค้นหรือเปลี่ยนตัวกรองด้านบน</text>
        </g>
      `;
      this.applyViewportTransform();
      return;
    }

    // Render edges first
    const edgesHtml = filtered.edges
      .map((edge, idx) => {
        const s = nodeMap.get(edge.source);
        const t = nodeMap.get(edge.target);
        if (!s || !t) return '';

        const meta = RELATION_META[edge.relationType];
        const isHighlighted = !hasHighlight || this.highlightedEdgeIds.has(edge.id);
        const isSelected = this.selectedEdgeId === edge.id;

        const dx = t.x - s.x;
        const dy = t.y - s.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len;
        const ny = dx / len;
        const curveOffset = (idx % 2 === 0 ? 1 : -1) * 18;
        const cx = (s.x + t.x) / 2 + nx * curveOffset;
        const cy = (s.y + t.y) / 2 + ny * curveOffset;

        // Offset start & end away from node radius
        const rSrc = (fullDegrees[s.id] || 0) >= 4 ? 26 : 21;
        const rTgt = (fullDegrees[t.id] || 0) >= 4 ? 28 : 23;
        const sx = s.x + (dx / len) * rSrc;
        const sy = s.y + (dy / len) * rSrc;
        const tx = t.x - (dx / len) * rTgt;
        const ty = t.y - (dy / len) * rTgt;

        const opacity = isHighlighted ? (isSelected ? 1 : 0.88) : 0.16;
        const strokeWidth = isSelected ? 3.5 : isHighlighted && hasHighlight ? 2.6 : 1.8;
        const dashAttr = meta.dashed ? 'stroke-dasharray="5,4"' : isHighlighted && hasHighlight ? 'class="flow-line-light"' : '';

        const midLabelX = 0.25 * sx + 0.5 * cx + 0.25 * tx;
        const midLabelY = 0.25 * sy + 0.5 * cy + 0.25 * ty;

        return `
          <g data-edge-id="${edge.id}" class="cursor-pointer" style="opacity:${opacity}">
            <path d="M ${sx} ${sy} Q ${cx} ${cy} ${tx} ${ty}" fill="none" stroke="transparent" stroke-width="14" />
            <path d="M ${sx} ${sy} Q ${cx} ${cy} ${tx} ${ty}" fill="none" stroke="${meta.color}" stroke-width="${strokeWidth}" ${dashAttr} marker-end="url(#${meta.markerId})" />
            ${
              edge.amountLabel && isHighlighted
                ? `
                  <rect x="${midLabelX - 24}" y="${midLabelY - 9}" width="48" height="16" rx="4" fill="#ffffff" stroke="${meta.color}" stroke-width="0.9" />
                  <text x="${midLabelX}" y="${midLabelY + 2}" text-anchor="middle" font-size="9" font-weight="700" fill="${meta.color}">${edge.amountLabel}</text>
                `
                : ''
            }
          </g>
        `;
      })
      .join('');

    // Render nodes on top
    const nodesHtml = filtered.nodes
      .map((node) => {
        const group = ENTITY_GROUPS.find((g) => g.id === node.groupId)!;
        const deg = fullDegrees[node.id] || 0;
        const isDense = deg >= 4;
        const radius = isDense ? 24 : 19;
        const isHighlighted = !hasHighlight || this.highlightedNodeIds.has(node.id);
        const isSelected = this.selectedNodeId === node.id;
        const opacity = isHighlighted ? 1 : 0.22;

        return `
          <g data-node-id="${node.id}" transform="translate(${node.x}, ${node.y})" class="cursor-pointer" style="opacity:${opacity}">
            ${
              isDense
                ? `<circle r="${radius + 6}" fill="none" stroke="${group.color}" stroke-width="1.8" stroke-dasharray="4,2" opacity="0.75" />`
                : ''
            }
            ${
              isSelected
                ? `<circle r="${radius + 10}" fill="none" stroke="#0f172a" stroke-width="2" />`
                : ''
            }
            <circle r="${radius}" fill="${group.bgTint}" stroke="${group.color}" stroke-width="${isDense ? 3 : 2.2}" />
            <text y="5" text-anchor="middle" font-size="${isDense ? 15 : 13}">${CATEGORY_ICON[node.category]}</text>

            ${
              isDense
                ? `
                  <rect x="${radius - 8}" y="${-radius - 6}" width="24" height="14" rx="4" fill="#be123c" />
                  <text x="${radius + 4}" y="${-radius + 4}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#ffffff">D:${deg}</text>
                `
                : ''
            }

            <rect x="-66" y="${radius + 6}" width="132" height="20" rx="5" fill="#ffffff" fill-opacity="0.95" stroke="${isSelected ? '#0f172a' : '#cbd5e1'}" stroke-width="1" />
            <text y="${radius + 19}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f172a">${node.shortLabel}</text>
          </g>
        `;
      })
      .join('');

    vp.innerHTML = edgesHtml + nodesHtml;
    this.applyViewportTransform();

    // Attach edge click listeners directly on newly rendered edge groups
    vp.querySelectorAll('[data-edge-id]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const edgeId = el.getAttribute('data-edge-id');
        if (edgeId) this.selectEdge(edgeId);
      });
    });
  }
}

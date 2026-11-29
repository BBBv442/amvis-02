import { CLEANSING_STAGES, Cleansing3DPipeline } from './lib/cleansing3d';
import { DOC_SEGMENTS } from './lib/launderingCaseData';
import { LaunderingNodeGraphController } from './lib/nodeGraphView';

declare global {
  interface Window {
    showToast?: (msg: string, title?: string) => void;
    AMVIS_ENHANCE?: {
      startCleansing3D: () => void;
      jumpToStage3D: (stage: number) => void;
      replayCleansing3D: () => void;
      togglePlayPause3D: () => void;
      resetCamera3D: () => void;
      skipToPreview: () => void;
      initDualSyncGraph: () => void;
      switchDualRightTab: (tab: 'graph' | 'structured') => void;
      syncDocPiiMasking: (isMasked: boolean) => void;
      highlightDocSegments: (segmentIds: string[], sourceLabel: string) => void;
    };
  }
}

let pipeline3D: Cleansing3DPipeline | null = null;
let graphCtrl: LaunderingNodeGraphController | null = null;
let is3DPlaying = false;
let currentPiiMasked = true;
let activeHighlightedSegments: string[] = [];

function notify(msg: string, title?: string): void {
  if (typeof window.showToast === 'function') {
    window.showToast(msg, title);
  }
}

function update3DStageUI(stage: number): void {
  const meta = CLEANSING_STAGES.find((s) => s.stage === stage) || CLEANSING_STAGES[0];
  const captionTitle = document.getElementById('cleansing-3d-stage-title');
  const captionDesc = document.getElementById('cleansing-3d-stage-desc');
  const captionBadge = document.getElementById('cleansing-3d-stage-badge');
  const stageEl = document.getElementById('cleansing-3d-viewport');

  if (captionTitle) captionTitle.textContent = meta.title;
  if (captionDesc) captionDesc.textContent = meta.thDesc;
  if (captionBadge) captionBadge.textContent = meta.badge;
  if (stageEl) stageEl.setAttribute('data-stage', String(stage));

  for (let i = 1; i <= 6; i++) {
    const stepEl = document.getElementById(`c-step-${i}`);
    const pillBtn = document.getElementById(`c3d-pill-${i}`);
    if (stepEl) {
      const icon = stepEl.querySelector('i');
      if (i < stage) {
        stepEl.className =
          'p-3 bg-emerald-50/70 rounded-xl border border-emerald-200 flex items-center justify-between text-emerald-900 cursor-pointer transition hover:border-emerald-400';
        if (icon) icon.className = 'fa-solid fa-circle-check text-emerald-600';
      } else if (i === stage) {
        stepEl.className =
          'p-3 bg-amber-50 rounded-xl border-2 border-amber-400 flex items-center justify-between text-amber-950 cursor-pointer transition shadow-xs';
        if (icon) icon.className = 'fa-solid fa-circle-notch animate-spin text-amber-600';
      } else {
        stepEl.className =
          'p-3 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-slate-500 cursor-pointer transition hover:border-slate-300';
        if (icon) icon.className = 'fa-solid fa-clock text-slate-400';
      }
    }

    if (pillBtn) {
      pillBtn.className =
        i === stage
          ? 'px-2.5 py-1 rounded-lg text-[11px] font-heading font-semibold bg-emerald-600 text-white shadow-xs whitespace-nowrap transition'
          : 'px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 whitespace-nowrap transition';
    }
  }
}

function completeAllSixStepsUI(): void {
  for (let i = 1; i <= 6; i++) {
    const stepEl = document.getElementById(`c-step-${i}`);
    if (!stepEl) continue;
    stepEl.className =
      'p-3 bg-emerald-50/70 rounded-xl border border-emerald-200 flex items-center justify-between text-emerald-900 cursor-pointer transition hover:border-emerald-400';
    const icon = stepEl.querySelector('i');
    if (icon) icon.className = 'fa-solid fa-circle-check text-emerald-600';
  }

  const statusBadge = document.getElementById('cleansing-status-badge');
  if (statusBadge) {
    statusBadge.textContent = 'เสร็จสิ้น 100% (6/6 ขั้นตอน)';
    statusBadge.className =
      'px-3 py-1 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-full text-xs font-semibold';
  }
  const previewBox = document.getElementById('cleansing-preview-box');
  previewBox?.classList.remove('hidden');

  const playBtn = document.getElementById('c3d-play-btn');
  if (playBtn) {
    playBtn.innerHTML = '<i class="fa-solid fa-rotate-right mr-1"></i> เล่นซ้ำ 6 ขั้นตอน';
  }
  is3DPlaying = false;
}

function ensurePipeline3D(): Cleansing3DPipeline | null {
  const viewport = document.getElementById('cleansing-3d-viewport');
  if (!viewport) return null;

  if (!pipeline3D) {
    pipeline3D = new Cleansing3DPipeline(viewport, {
      onStageChange: (stage) => {
        update3DStageUI(stage);
      },
      onSequenceComplete: () => {
        completeAllSixStepsUI();
        notify('กระบวนการ 3D Vision Cleansing 6 ขั้นตอนเสร็จสมบูรณ์ พร้อมตรวจทาน Dual-Sync และ Node Graph');
      },
    });
  } else {
    pipeline3D.resize();
  }
  return pipeline3D;
}

function formatSegmentHtml(text: string, isMasked: boolean): string {
  let out = text;

  const replacements: Array<{ target: string; id: string; maskedText: string; isPii: boolean }> = [
    {
      target: 'ผู้ต้องหานิรนาม A (นามสมมุติ)',
      id: 'box-0',
      maskedText: 'ผู้ต้องหานิรนาม A (นามสมมุติ)',
      isPii: false,
    },
    {
      target: '123-4-56789-0',
      id: 'box-3',
      maskedText: '███-█-█████-█',
      isPii: true,
    },
    {
      target: '408-2-91044-1',
      id: 'box-3b',
      maskedText: '███-█-█████-█',
      isPii: true,
    },
    {
      target: 'ขก 9999 กทม',
      id: 'box-2',
      maskedText: 'ขก 9999 กทม',
      isPii: false,
    },
    {
      target: '54321 อ.เมือง จ.เชียงใหม่',
      id: 'box-4',
      maskedText: '█████ อ.เมือง จ.เชียงใหม่',
      isPii: true,
    },
    {
      target: '45,000,000 บาท',
      id: 'box-val',
      maskedText: '45,000,000 บาท',
      isPii: false,
    },
  ];

  replacements.forEach((rep) => {
    if (!out.includes(rep.target)) return;
    if (rep.isPii && isMasked) {
      out = out.replace(
        rep.target,
        `<span id="${rep.id}" class="bounding-box bg-slate-900 text-slate-900 border border-slate-900 px-1.5 py-0.5 rounded font-mono font-bold select-none" title="ข้อมูลถูกคาดดำด้วย PII Masking">${rep.maskedText}</span>`
      );
    } else {
      out = out.replace(
        rep.target,
        `<span id="${rep.id}" class="bounding-box bg-emerald-50 text-emerald-900 border border-emerald-400 px-1.5 py-0.5 rounded font-bold">${rep.target}</span>`
      );
    }
  });

  return out;
}

function renderDocumentSegments(): void {
  const container = document.getElementById('dual-doc-segments');
  if (!container) return;

  const activeSet = new Set(activeHighlightedSegments);

  container.innerHTML = DOC_SEGMENTS.map((seg) => {
    const isActive = activeSet.has(seg.id);
    const activeClasses = isActive
      ? 'bg-emerald-50 border-emerald-400 ring-2 ring-emerald-400/50 shadow-sm'
      : 'bg-white border-slate-200/80 hover:border-emerald-300 hover:bg-slate-50/70';

    return `
      <button type="button" data-doc-segment="${seg.id}" class="w-full text-left p-3 rounded-xl border transition-all duration-200 block ${activeClasses}">
        <div class="flex items-center justify-between gap-2 mb-1">
          <span class="text-[11px] font-heading font-bold ${isActive ? 'text-emerald-800' : 'text-slate-800'}">${seg.clauseLabel} · ${seg.title}</span>
          ${
            isActive
              ? '<span class="text-[10px] font-semibold text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200 whitespace-nowrap">กำลังอ้างอิงใน Graph</span>'
              : '<span class="text-[10px] text-slate-400 whitespace-nowrap">คลิกเพื่อดูใน Graph</span>'
          }
        </div>
        <p class="text-xs text-slate-700 leading-relaxed">${formatSegmentHtml(seg.text, currentPiiMasked)}</p>
      </button>
    `;
  }).join('');

  container.querySelectorAll('[data-doc-segment]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const segId = btn.getAttribute('data-doc-segment');
      if (!segId) return;
      highlightDocSegments([segId], 'คลิกจากเอกสารต้นฉบับ');
      graphCtrl?.focusNodesFromDocSegment(segId);
      switchDualRightTab('graph');
    });
  });
}

function highlightDocSegments(segmentIds: string[], sourceLabel: string): void {
  activeHighlightedSegments = segmentIds;
  renderDocumentSegments();

  const statusPill = document.getElementById('doc-link-status');
  if (statusPill) {
    if (segmentIds.length > 0) {
      statusPill.textContent = `เชื่อมโยง: ${sourceLabel} (${segmentIds.length} วรรค)`;
      statusPill.className = 'text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200';
    } else {
      statusPill.textContent = 'คำสั่ง ย. 842/2567';
      statusPill.className = 'text-[11px] text-slate-500 font-mono';
    }
  }

  if (segmentIds.length > 0) {
    const firstEl = document.querySelector(`[data-doc-segment="${segmentIds[0]}"]`);
    if (firstEl) {
      firstEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }
}

function initDualSyncGraph(): void {
  renderDocumentSegments();

  const graphRoot = document.getElementById('laundering-node-graph-root');
  if (graphRoot && !graphCtrl) {
    graphCtrl = new LaunderingNodeGraphController(graphRoot, {
      onHighlightDocSegments: (segIds, sourceLabel) => {
        highlightDocSegments(segIds, sourceLabel);
      },
      onNotify: (msg, title) => notify(msg, title),
    });
  }
}

function switchDualRightTab(tab: 'graph' | 'structured'): void {
  const graphPanel = document.getElementById('dual-right-graph-panel');
  const structuredPanel = document.getElementById('dual-right-structured-panel');
  const btnGraph = document.getElementById('tab-dual-graph');
  const btnStructured = document.getElementById('tab-dual-structured');

  if (!graphPanel || !structuredPanel) return;

  if (tab === 'graph') {
    graphPanel.classList.remove('hidden');
    structuredPanel.classList.add('hidden');
    if (btnGraph) {
      btnGraph.className =
        'px-3.5 py-1.5 rounded-lg text-xs font-heading font-semibold bg-white text-emerald-800 shadow-xs whitespace-nowrap transition';
    }
    if (btnStructured) {
      btnStructured.className =
        'px-3.5 py-1.5 rounded-lg text-xs font-heading font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap transition';
    }
    initDualSyncGraph();
  } else {
    graphPanel.classList.add('hidden');
    structuredPanel.classList.remove('hidden');
    if (btnStructured) {
      btnStructured.className =
        'px-3.5 py-1.5 rounded-lg text-xs font-heading font-semibold bg-white text-emerald-800 shadow-xs whitespace-nowrap transition';
    }
    if (btnGraph) {
      btnGraph.className =
        'px-3.5 py-1.5 rounded-lg text-xs font-heading font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap transition';
    }
  }
}

window.AMVIS_ENHANCE = {
  startCleansing3D: () => {
    const statusBadge = document.getElementById('cleansing-status-badge');
    if (statusBadge) {
      statusBadge.textContent = 'กำลังประมวลผล 3D Pipeline...';
      statusBadge.className =
        'px-3 py-1 bg-amber-50 text-amber-800 border border-amber-200 rounded-full text-xs font-semibold';
    }
    document.getElementById('cleansing-preview-box')?.classList.add('hidden');

    const pipe = ensurePipeline3D();
    if (pipe) {
      is3DPlaying = true;
      const playBtn = document.getElementById('c3d-play-btn');
      if (playBtn) playBtn.innerHTML = '<i class="fa-solid fa-pause mr-1"></i> หยุดชั่วคราว';
      pipe.playSequence();
    }
  },

  jumpToStage3D: (stage: number) => {
    const pipe = ensurePipeline3D();
    if (!pipe) return;
    pipe.pauseSequence();
    is3DPlaying = false;
    const playBtn = document.getElementById('c3d-play-btn');
    if (playBtn) playBtn.innerHTML = '<i class="fa-solid fa-play mr-1"></i> เล่นต่อ';
    pipe.setStage(stage);
  },

  replayCleansing3D: () => {
    const pipe = ensurePipeline3D();
    if (!pipe) return;
    is3DPlaying = true;
    const playBtn = document.getElementById('c3d-play-btn');
    if (playBtn) playBtn.innerHTML = '<i class="fa-solid fa-pause mr-1"></i> หยุดชั่วคราว';
    pipe.playSequence();
  },

  togglePlayPause3D: () => {
    const pipe = ensurePipeline3D();
    if (!pipe) return;
    const playBtn = document.getElementById('c3d-play-btn');
    if (is3DPlaying) {
      pipe.pauseSequence();
      is3DPlaying = false;
      if (playBtn) playBtn.innerHTML = '<i class="fa-solid fa-play mr-1"></i> เล่นต่อ';
    } else {
      is3DPlaying = true;
      if (playBtn) playBtn.innerHTML = '<i class="fa-solid fa-pause mr-1"></i> หยุดชั่วคราว';
      pipe.playSequence();
    }
  },

  resetCamera3D: () => {
    pipeline3D?.resetView();
  },

  skipToPreview: () => {
    const pipe = ensurePipeline3D();
    pipe?.pauseSequence();
    pipe?.setStage(6);
    completeAllSixStepsUI();
  },

  initDualSyncGraph,
  switchDualRightTab,

  syncDocPiiMasking: (isMasked: boolean) => {
    currentPiiMasked = isMasked;
    renderDocumentSegments();
  },

  highlightDocSegments,
};

if (document.readyState !== 'loading') {
  renderDocumentSegments();
} else {
  document.addEventListener('DOMContentLoaded', () => {
    renderDocumentSegments();
  });
}

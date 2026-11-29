export type EntityGroupId = 'group_core' | 'group_mule' | 'group_shell' | 'group_assets';
export type NodeCategory = 'person' | 'account' | 'company' | 'asset';
export type EdgeRelationType = 'money_transfer' | 'nominee_control' | 'asset_acquisition';

export interface DocumentSegment {
  id: string;
  clauseLabel: string;
  title: string;
  text: string;
  piiFields?: { masked: string; unmasked: string; fieldKey: string }[];
}

export interface LaunderingNode {
  id: string;
  label: string;
  shortLabel: string;
  role: string;
  groupId: EntityGroupId;
  category: NodeCategory;
  amountThb: number;
  amountLabel: string;
  riskNote: string;
  docSegmentIds: string[];
  x: number;
  y: number;
}

export interface LaunderingEdge {
  id: string;
  source: string;
  target: string;
  relationType: EdgeRelationType;
  label: string;
  amountThb?: number;
  amountLabel?: string;
  channel: string;
  dateLabel: string;
  docSegmentIds: string[];
}

export interface GroupMeta {
  id: EntityGroupId;
  name: string;
  shortName: string;
  color: string;
  bgTint: string;
  borderTint: string;
  textTint: string;
}

export interface GraphFilterCriteria {
  searchQuery?: string;
  groupId?: EntityGroupId | 'all';
  category?: NodeCategory | 'all';
  relationType?: EdgeRelationType | 'all';
  denseOnly?: boolean;
  minDenseDegree?: number;
}

export const DEFAULT_DENSE_DEGREE = 4;

export const ENTITY_GROUPS: GroupMeta[] = [
  {
    id: 'group_core',
    name: 'กลุ่มที่ 1: แกนนำและเครือญาติ',
    shortName: 'แกนนำและเครือญาติ',
    color: '#dc2626',
    bgTint: '#fef2f2',
    borderTint: '#fecaca',
    textTint: '#991b1b',
  },
  {
    id: 'group_mule',
    name: 'กลุ่มที่ 2: เครือข่ายบัญชีม้าและตัวแทน',
    shortName: 'บัญชีม้าและตัวแทน',
    color: '#d97706',
    bgTint: '#fffbeb',
    borderTint: '#fde68a',
    textTint: '#92400e',
  },
  {
    id: 'group_shell',
    name: 'กลุ่มที่ 3: นอมินีและนิติบุคคลบังหน้า',
    shortName: 'นอมินีและนิติบุคคล',
    color: '#2563eb',
    bgTint: '#eff6ff',
    borderTint: '#bfdbfe',
    textTint: '#1e40af',
  },
  {
    id: 'group_assets',
    name: 'กลุ่มที่ 4: ทรัพย์สินและสินทรัพย์ดิจิทัล',
    shortName: 'ทรัพย์สินยึดอายัด',
    color: '#059669',
    bgTint: '#ecfdf5',
    borderTint: '#a7f3d0',
    textTint: '#065f46',
  },
];

export const DOC_SEGMENTS: DocumentSegment[] = [
  {
    id: 'seg-header',
    clauseLabel: 'ส่วนหัวคำสั่ง',
    title: 'คำสั่งสำนักงาน ปปง. ที่ ย. 842/2567 (คดีดำ AML-2567-0089)',
    text: 'อาศัยอำนาจตามมาตรา 48 แห่ง พ.ร.บ. ป้องกันและปราบปรามการฟอกเงิน พ.ศ. 2542 คณะกรรมการธุรกรรมมีมติยึดและอายัดทรัพย์สินเครือข่ายพนันออนไลน์ UFA-Gold นำโดย ผู้ต้องหานิรนาม A (นามสมมุติ) และผู้ร่วมกระทำผิดรวม 3 กลุ่มเครือข่าย มูลค่าทรัพย์สินหมุนเวียนและยึดอายัดกว่า 145,000,000 บาท',
  },
  {
    id: 'seg-core',
    clauseLabel: 'ข้อ 1.1',
    title: 'กลุ่มแกนนำผู้บงการและเครือญาติผู้ถือครองทรัพย์แทน',
    text: 'ผู้ต้องหานิรนาม A (นามสมมุติ) ทำหน้าที่เป็นผู้รับผลประโยชน์หลักจากแพลตฟอร์มพนันออนไลน์ UFA-Gold และได้โอนยักย้ายเงินสดรวม 32,000,000 บาท ผ่าน นางสาวนิรนาม B (นามสมมุติ) ซึ่งเป็นภรรยา เพื่อปกปิดแหล่งที่มา รวมถึงมอบหมายให้ นายนิรนาม C (นามสมมุติ) พี่เขย เข้าควบคุมการบริหารจัดการนิติบุคคลบังหน้า',
  },
  {
    id: 'seg-mule',
    clauseLabel: 'ข้อ 1.2',
    title: 'กลุ่มนายหน้าจัดหาบัญชีม้าและการแตกยอดเงิน (Smurfing)',
    text: 'พบพฤติการณ์การว่าจ้าง นายนิรนาม D (นามสมมุติ) ให้จัดหาบัญชีม้าจำนวนมาก โดยใช้บัญชีของ นางนิรนาม E (นามสมมุติ) ธนาคารกสิกรไทย เลขที่ 123-4-56789-0 รับโอนเงินจากเว็บพนันจำนวน 45,000,000 บาท และบัญชีของ นายนิรนาม F (นามสมมุติ) ธนาคารไทยพาณิชย์ เลขที่ 408-2-91044-1 รับโอนอีก 28,000,000 บาท เพื่อหมุนเวียนโอนต่อเป็นทอดๆ ภายใน 15 นาทีหลังรับยอด',
  },
  {
    id: 'seg-shell',
    clauseLabel: 'ข้อ 1.3',
    title: 'กลุ่มนิติบุคคลบังหน้าและกรรมการนอมินี',
    text: 'เงินจากบัญชีม้าของ นางนิรนาม E (นามสมมุติ) และ นายนิรนาม F (นามสมมุติ) ถูกโอนเข้าสู่ บริษัท สยามโกลด์ เอ็นเตอร์ไพรส์ จำกัด รวม 48,000,000 บาท โดยอ้างว่าเป็นค่าซื้อขายทองคำและที่ปรึกษาทางการตลาด โดยมี นายนิรนาม G (นามสมมุติ) ลงชื่อเป็นกรรมการนอมินีภายใต้การสั่งการของ นายนิรนาม C (นามสมมุติ)',
  },
  {
    id: 'seg-asset-car',
    clauseLabel: 'ข้อ 2.1',
    title: 'การยักย้ายเงินซื้อรถยนต์หรู (Asset Conversion)',
    text: 'บริษัท สยามโกลด์ เอ็นเตอร์ไพรส์ จำกัด และ นางสาวนิรนาม B (นามสมมุติ) ได้จ่ายเงินผ่าน นายนิรนาม H (นามสมมุติ) นายหน้าจัดหาทรัพย์สิน เพื่อซื้อรถยนต์หรู Porsche 911 Carrera ทะเบียน ขก 9999 กทม มูลค่า 15,000,000 บาท โดยจดทะเบียนครอบครองในชื่อบุคคลใกล้ชิด',
  },
  {
    id: 'seg-asset-land',
    clauseLabel: 'ข้อ 2.2',
    title: 'การฟอกเงินผ่านอสังหาริมทรัพย์ จ.เชียงใหม่',
    text: 'นายนิรนาม H (นามสมมุติ) ยังได้รับโอนเงินอีก 25,000,000 บาท จาก บริษัท สยามโกลด์ เอ็นเตอร์ไพรส์ จำกัด เพื่อนำไปกว้านซื้อที่ดินตามโฉนดเลขที่ 54321 อ.เมือง จ.เชียงใหม่ เนื้อที่ 5 ไร่ 2 งาน ก่อนโอนกรรมสิทธิ์แฝงกลับมาให้ นายนิรนาม C (นามสมมุติ) ถือครองแทน',
  },
  {
    id: 'seg-asset-crypto',
    clauseLabel: 'ข้อ 2.3',
    title: 'การแปลงสภาพเป็นสินทรัพย์ดิจิทัลผ่าน Mixer (Crypto Layering)',
    text: 'ส่วนที่เหลือจากบัญชีม้าของ นายนิรนาม F (นามสมมุติ) มูลค่า 15,000,000 บาท ถูกแปลงเป็นเหรียญ Tether (USDT) และ Bitcoin (BTC) โอนเข้าสู่กระเป๋า Cold Wallet ผ่านบริการ Crypto Mixer ก่อนส่งคีย์ส่วนตัวให้ ผู้ต้องหานิรนาม A (นามสมมุติ) และ นางสาวนิรนาม B (นามสมมุติ) เก็บรักษา',
  },
  {
    id: 'seg-seizure',
    clauseLabel: 'ข้อ 3',
    title: 'บัญชีทรัพย์สินที่คณะกรรมการมีคำสั่งยึดและอายัดชั่วคราว',
    text: 'ให้ดำเนินการอายัดเงินฝากธนาคารกสิกรไทย เลขที่ 123-4-56789-0 ยอดคงเหลือ 45,000,000 บาท รถยนต์หรู Porsche ทะเบียน ขก 9999 กทม มูลค่า 15,000,000 บาท โฉนดที่ดิน 54321 จ.เชียงใหม่ มูลค่า 25,000,000 บาท และสินทรัพย์ดิจิทัลใน Cold Wallet มูลค่า 15,000,000 บาท รวมทรัพย์สินที่ติดตามยึดได้ในชั้นนี้ไว้ในความดูแลของ กองบริหารจัดการทรัพย์สิน (บส.)',
  },
];

export const LAUNDERING_GRAPH_NODES: LaunderingNode[] = [
  // Group 1: แกนนำและเครือญาติ
  {
    id: 'node_suspect_a',
    label: 'ผู้ต้องหานิรนาม A (นามสมมุติ)',
    shortLabel: 'ผู้ต้องหานิรนาม A',
    role: 'แกนนำเครือข่ายฟอกเงิน (ผู้บงการ)',
    groupId: 'group_core',
    category: 'person',
    amountThb: 145000000,
    amountLabel: '145,000,000 บาท',
    riskNote: 'สั่งการยักย้ายเงินพนันออนไลน์ UFA-Gold กระจาย 3 เครือข่าย',
    docSegmentIds: ['seg-header', 'seg-core', 'seg-asset-crypto'],
    x: 420,
    y: 70,
  },
  {
    id: 'node_suspect_b',
    label: 'นางสาวนิรนาม B (นามสมมุติ)',
    shortLabel: 'น.ส. นิรนาม B',
    role: 'ภรรยา / ผู้ถือครองทรัพย์สินแทน',
    groupId: 'group_core',
    category: 'person',
    amountThb: 47000000,
    amountLabel: '47,000,000 บาท',
    riskNote: 'รับโอนเงินสด 32 ลบ. และร่วมครอบครองรถหรู/คีย์คริปโต',
    docSegmentIds: ['seg-core', 'seg-asset-car', 'seg-asset-crypto'],
    x: 680,
    y: 90,
  },
  {
    id: 'node_suspect_c',
    label: 'นายนิรนาม C (นามสมมุติ)',
    shortLabel: 'นายนิรนาม C',
    role: 'พี่เขย / ผู้คุมบริษัทบังหน้า',
    groupId: 'group_core',
    category: 'person',
    amountThb: 48000000,
    amountLabel: '48,000,000 บาท',
    riskNote: 'ควบคุม บ.สยามโกลด์ฯ และรับโอนกรรมสิทธิ์แฝงที่ดินเชียงใหม่',
    docSegmentIds: ['seg-core', 'seg-shell', 'seg-asset-land'],
    x: 190,
    y: 110,
  },

  // Group 2: เครือข่ายบัญชีม้าและตัวแทน
  {
    id: 'node_platform_ufa',
    label: 'เว็บพนันออนไลน์ UFA-Gold',
    shortLabel: 'เว็บพนัน UFA-Gold',
    role: 'แหล่งเงินกระทำความผิดมูลฐาน',
    groupId: 'group_mule',
    category: 'account',
    amountThb: 145000000,
    amountLabel: '145,000,000 บาท',
    riskNote: 'ต้นทางรายรับผิดกฎหมายจากพนันออนไลน์ข้ามชาติ',
    docSegmentIds: ['seg-header', 'seg-core', 'seg-mule'],
    x: 130,
    y: 235,
  },
  {
    id: 'node_broker_d',
    label: 'นายนิรนาม D (นามสมมุติ)',
    shortLabel: 'นายนิรนาม D',
    role: 'นายหน้าจัดหาบัญชีม้า',
    groupId: 'group_mule',
    category: 'person',
    amountThb: 73000000,
    amountLabel: '73,000,000 บาท',
    riskNote: 'จัดหาบัญชีม้า KBANK และ SCB เพื่อแตกยอดเงินภายใน 15 นาที',
    docSegmentIds: ['seg-mule'],
    x: 340,
    y: 215,
  },
  {
    id: 'node_mule_e',
    label: 'นางนิรนาม E (นามสมมุติ)',
    shortLabel: 'นางนิรนาม E (ม้า KBANK)',
    role: 'เจ้าของบัญชีม้ากสิกรไทย',
    groupId: 'group_mule',
    category: 'person',
    amountThb: 45000000,
    amountLabel: '45,000,000 บาท',
    riskNote: 'บัญชีพักเงินหลักเลขที่ 123-4-56789-0 (อายัดแล้ว)',
    docSegmentIds: ['seg-mule', 'seg-shell', 'seg-seizure'],
    x: 260,
    y: 345,
  },
  {
    id: 'node_mule_f',
    label: 'นายนิรนาม F (นามสมมุติ)',
    shortLabel: 'นายนิรนาม F (ม้า SCB)',
    role: 'เจ้าของบัญชีม้าไทยพาณิชย์',
    groupId: 'group_mule',
    category: 'person',
    amountThb: 28000000,
    amountLabel: '28,000,000 บาท',
    riskNote: 'บัญชี 408-2-91044-1 โอนเข้าบริษัทบังหน้าและแปลงเป็น USDT',
    docSegmentIds: ['seg-mule', 'seg-shell', 'seg-asset-crypto'],
    x: 470,
    y: 295,
  },

  // Group 3: นอมินีและนิติบุคคลบังหน้า
  {
    id: 'node_nominee_g',
    label: 'นายนิรนาม G (นามสมมุติ)',
    shortLabel: 'นายนิรนาม G (นอมินี)',
    role: 'กรรมการนอมินีรับจ้างลงนาม',
    groupId: 'group_shell',
    category: 'person',
    amountThb: 48000000,
    amountLabel: '48,000,000 บาท',
    riskNote: 'กรรมการบริษัทบังหน้าตามคำสั่งของนายนิรนาม C',
    docSegmentIds: ['seg-shell'],
    x: 90,
    y: 445,
  },
  {
    id: 'node_shell_co',
    label: 'บริษัท สยามโกลด์ เอ็นเตอร์ไพรส์ จำกัด',
    shortLabel: 'บ.สยามโกลด์ฯ (บังหน้า)',
    role: 'นิติบุคคลบังหน้าฟอกเงิน',
    groupId: 'group_shell',
    category: 'company',
    amountThb: 48000000,
    amountLabel: '48,000,000 บาท',
    riskNote: 'สร้างธุรกรรมอำพรางซื้อขายทองคำและที่ปรึกษาการตลาด',
    docSegmentIds: ['seg-shell', 'seg-asset-car', 'seg-asset-land'],
    x: 330,
    y: 465,
  },
  {
    id: 'node_broker_h',
    label: 'นายนิรนาม H (นามสมมุติ)',
    shortLabel: 'นายนิรนาม H (นายหน้า)',
    role: 'นายหน้าอสังหาฯ และรถหรู',
    groupId: 'group_shell',
    category: 'person',
    amountThb: 40000000,
    amountLabel: '40,000,000 บาท',
    riskNote: 'รับเงินอำพรางไปจัดซื้อรถ Porsche และที่ดินเชียงใหม่',
    docSegmentIds: ['seg-asset-car', 'seg-asset-land'],
    x: 590,
    y: 410,
  },

  // Group 4: ทรัพย์สินและสินทรัพย์ดิจิทัล
  {
    id: 'node_asset_kbank',
    label: 'บัญชีเงินฝากกสิกรไทย (อายัด)',
    shortLabel: 'บัญชี KBANK 45 ลบ.',
    role: 'บัญชีเงินฝากถูกอายัด ม.48',
    groupId: 'group_assets',
    category: 'asset',
    amountThb: 45000000,
    amountLabel: '45,000,000 บาท',
    riskNote: 'อายัดเงินคงเหลือในบัญชีม้า 123-4-56789-0',
    docSegmentIds: ['seg-mule', 'seg-seizure'],
    x: 170,
    y: 575,
  },
  {
    id: 'node_asset_land',
    label: 'ที่ดินโฉนด 54321 จ.เชียงใหม่',
    shortLabel: 'โฉนด 54321 เชียงใหม่',
    role: 'อสังหาริมทรัพย์ 5 ไร่ 2 งาน',
    groupId: 'group_assets',
    category: 'asset',
    amountThb: 25000000,
    amountLabel: '25,000,000 บาท',
    riskNote: 'จดทะเบียนระงับการโอน ณ สำนักงานที่ดิน จ.เชียงใหม่',
    docSegmentIds: ['seg-asset-land', 'seg-seizure'],
    x: 470,
    y: 575,
  },
  {
    id: 'node_asset_car',
    label: 'รถยนต์หรู Porsche 911 (ขก 9999 กทม)',
    shortLabel: 'Porsche 911 (ขก 9999)',
    role: 'ยานพาหนะยึดเข้าคลัง บส.',
    groupId: 'group_assets',
    category: 'asset',
    amountThb: 15000000,
    amountLabel: '15,000,000 บาท',
    riskNote: 'เก็บรักษา ณ อาคารจอดรถนิรภัย ปปง. สะพานหัวช้าง',
    docSegmentIds: ['seg-asset-car', 'seg-seizure'],
    x: 760,
    y: 515,
  },
  {
    id: 'node_asset_crypto',
    label: 'Cold Wallet (USDT / BTC)',
    shortLabel: 'Crypto Cold Wallet',
    role: 'สินทรัพย์ดิจิทัลผ่าน Mixer',
    groupId: 'group_assets',
    category: 'asset',
    amountThb: 15000000,
    amountLabel: '15,000,000 บาท',
    riskNote: 'ยึด Private Keys โอนเข้ากระเป๋ากลาง ศทส. ปปง.',
    docSegmentIds: ['seg-asset-crypto', 'seg-seizure'],
    x: 770,
    y: 255,
  },
];

export const LAUNDERING_GRAPH_EDGES: LaunderingEdge[] = [
  // Core & Platform controls
  {
    id: 'edge-1',
    source: 'node_suspect_a',
    target: 'node_platform_ufa',
    relationType: 'nominee_control',
    label: 'บงการ/รับผลประโยชน์',
    amountThb: 145000000,
    amountLabel: '145 ลบ.',
    channel: 'เครือข่ายเว็บพนัน',
    dateLabel: 'ม.ค. 2567',
    docSegmentIds: ['seg-header', 'seg-core'],
  },
  {
    id: 'edge-2',
    source: 'node_suspect_a',
    target: 'node_suspect_b',
    relationType: 'money_transfer',
    label: 'ยักย้ายเงินสดให้ถือแทน',
    amountThb: 32000000,
    amountLabel: '32 ลบ.',
    channel: 'เงินสด / โอนแฝง',
    dateLabel: '10 ม.ค. 2567',
    docSegmentIds: ['seg-core'],
  },
  {
    id: 'edge-3',
    source: 'node_suspect_a',
    target: 'node_suspect_c',
    relationType: 'nominee_control',
    label: 'มอบหมายคุมนิติบุคคล',
    channel: 'สั่งการร่วมกระทำผิด',
    dateLabel: 'ม.ค. 2567',
    docSegmentIds: ['seg-core'],
  },
  {
    id: 'edge-4',
    source: 'node_suspect_a',
    target: 'node_broker_d',
    relationType: 'nominee_control',
    label: 'ว่าจ้างจัดหาบัญชีม้า',
    channel: 'ค่าจ้างจัดหาบัญชี',
    dateLabel: 'ม.ค. 2567',
    docSegmentIds: ['seg-mule'],
  },
  // Mule network flows
  {
    id: 'edge-5',
    source: 'node_platform_ufa',
    target: 'node_mule_e',
    relationType: 'money_transfer',
    label: 'โอนยอดรับแทงพนัน',
    amountThb: 45000000,
    amountLabel: '45 ลบ.',
    channel: 'KBank Auto Transfer',
    dateLabel: '12 ม.ค. 2567',
    docSegmentIds: ['seg-mule'],
  },
  {
    id: 'edge-6',
    source: 'node_platform_ufa',
    target: 'node_mule_f',
    relationType: 'money_transfer',
    label: 'โอนแตกยอด Smurfing',
    amountThb: 28000000,
    amountLabel: '28 ลบ.',
    channel: 'SCB Electronic',
    dateLabel: '12 ม.ค. 2567',
    docSegmentIds: ['seg-mule'],
  },
  {
    id: 'edge-7',
    source: 'node_broker_d',
    target: 'node_mule_e',
    relationType: 'nominee_control',
    label: 'ควบคุมบัญชีม้า KBANK',
    channel: 'ยึดบัตร/แอปฯ มือถือ',
    dateLabel: 'ม.ค. 2567',
    docSegmentIds: ['seg-mule'],
  },
  {
    id: 'edge-8',
    source: 'node_broker_d',
    target: 'node_mule_f',
    relationType: 'nominee_control',
    label: 'ควบคุมบัญชีม้า SCB',
    channel: 'ยึดบัตร/แอปฯ มือถือ',
    dateLabel: 'ม.ค. 2567',
    docSegmentIds: ['seg-mule'],
  },
  // Mule to Shell & Seized Account
  {
    id: 'edge-9',
    source: 'node_mule_e',
    target: 'node_shell_co',
    relationType: 'money_transfer',
    label: 'โอนอำพรางค่าทองคำ',
    amountThb: 35000000,
    amountLabel: '35 ลบ.',
    channel: 'โอนผ่านนิติบุคคล',
    dateLabel: '15 ม.ค. 2567',
    docSegmentIds: ['seg-shell'],
  },
  {
    id: 'edge-10',
    source: 'node_mule_f',
    target: 'node_shell_co',
    relationType: 'money_transfer',
    label: 'โอนค่าที่ปรึกษาปลอม',
    amountThb: 13000000,
    amountLabel: '13 ลบ.',
    channel: 'โอนผ่านนิติบุคคล',
    dateLabel: '16 ม.ค. 2567',
    docSegmentIds: ['seg-shell'],
  },
  {
    id: 'edge-11',
    source: 'node_mule_e',
    target: 'node_asset_kbank',
    relationType: 'asset_acquisition',
    label: 'ยอดคงเหลือถูกอายัด',
    amountThb: 45000000,
    amountLabel: '45 ลบ.',
    channel: 'คำสั่งอายัด ม.48',
    dateLabel: '28 ก.พ. 2567',
    docSegmentIds: ['seg-mule', 'seg-seizure'],
  },
  // Shell company & nominee links
  {
    id: 'edge-12',
    source: 'node_suspect_c',
    target: 'node_shell_co',
    relationType: 'nominee_control',
    label: 'สั่งการเบิกจ่าย',
    channel: 'ผู้มีอำนาจแฝง',
    dateLabel: 'ม.ค. 2567',
    docSegmentIds: ['seg-core', 'seg-shell'],
  },
  {
    id: 'edge-13',
    source: 'node_nominee_g',
    target: 'node_shell_co',
    relationType: 'nominee_control',
    label: 'กรรมการนอมินี',
    channel: 'ลงนามเอกสารเท็จ',
    dateLabel: 'ม.ค. 2567',
    docSegmentIds: ['seg-shell'],
  },
  {
    id: 'edge-14',
    source: 'node_shell_co',
    target: 'node_broker_h',
    relationType: 'money_transfer',
    label: 'โอนซื้อทรัพย์สินฟอกเงิน',
    amountThb: 40000000,
    amountLabel: '40 ลบ.',
    channel: 'เช็คสั่งจ่าย/โอน',
    dateLabel: '20 ม.ค. 2567',
    docSegmentIds: ['seg-asset-car', 'seg-asset-land'],
  },
  // Asset conversions
  {
    id: 'edge-15',
    source: 'node_broker_h',
    target: 'node_asset_car',
    relationType: 'asset_acquisition',
    label: 'จัดซื้อรถยนต์หรู',
    amountThb: 15000000,
    amountLabel: '15 ลบ.',
    channel: 'ซื้อรถ Porsche 911',
    dateLabel: '25 ม.ค. 2567',
    docSegmentIds: ['seg-asset-car', 'seg-seizure'],
  },
  {
    id: 'edge-16',
    source: 'node_suspect_b',
    target: 'node_broker_h',
    relationType: 'money_transfer',
    label: 'สมทบเงินซื้อรถหรู',
    amountThb: 5000000,
    amountLabel: '5 ลบ.',
    channel: 'เงินสดชำระส่วนต่าง',
    dateLabel: '25 ม.ค. 2567',
    docSegmentIds: ['seg-asset-car'],
  },
  {
    id: 'edge-17',
    source: 'node_suspect_b',
    target: 'node_asset_car',
    relationType: 'asset_acquisition',
    label: 'ครอบครองใช้ประโยชน์',
    channel: 'จดทะเบียนชื่อใกล้ชิด',
    dateLabel: '28 ม.ค. 2567',
    docSegmentIds: ['seg-asset-car'],
  },
  {
    id: 'edge-18',
    source: 'node_broker_h',
    target: 'node_asset_land',
    relationType: 'asset_acquisition',
    label: 'กว้านซื้อโฉนดเชียงใหม่',
    amountThb: 25000000,
    amountLabel: '25 ลบ.',
    channel: 'โอนที่ดินอำพราง',
    dateLabel: '02 ก.พ. 2567',
    docSegmentIds: ['seg-asset-land', 'seg-seizure'],
  },
  {
    id: 'edge-19',
    source: 'node_asset_land',
    target: 'node_suspect_c',
    relationType: 'nominee_control',
    label: 'ถือครองกรรมสิทธิ์แฝง',
    channel: 'สัญญาจะซื้อจะขายแฝง',
    dateLabel: '05 ก.พ. 2567',
    docSegmentIds: ['seg-asset-land'],
  },
  // Crypto path
  {
    id: 'edge-20',
    source: 'node_mule_f',
    target: 'node_asset_crypto',
    relationType: 'money_transfer',
    label: 'แปลง USDT ผ่าน Mixer',
    amountThb: 15000000,
    amountLabel: '15 ลบ.',
    channel: 'Blockchain Mixer',
    dateLabel: '18 ม.ค. 2567',
    docSegmentIds: ['seg-asset-crypto', 'seg-seizure'],
  },
  {
    id: 'edge-21',
    source: 'node_asset_crypto',
    target: 'node_suspect_a',
    relationType: 'nominee_control',
    label: 'ส่งมอบ Private Key',
    channel: 'Hardware Cold Wallet',
    dateLabel: '19 ม.ค. 2567',
    docSegmentIds: ['seg-asset-crypto'],
  },
  {
    id: 'edge-22',
    source: 'node_asset_crypto',
    target: 'node_suspect_b',
    relationType: 'nominee_control',
    label: 'สำรองคีย์ร่วมถือครอง',
    channel: 'Multi-sig Seed',
    dateLabel: '19 ม.ค. 2567',
    docSegmentIds: ['seg-asset-crypto'],
  },
];

export interface MoneyTrailPreset {
  id: string;
  label: string;
  description: string;
  nodeIds: string[];
  edgeIds: string[];
  docSegmentIds: string[];
}

export const MONEY_TRAIL_PRESETS: MoneyTrailPreset[] = [
  {
    id: 'trail_shell_assets',
    label: 'เส้นทาง 1: บัญชีม้า ➔ นิติบุคคลบังหน้า ➔ รถหรู/ที่ดิน',
    description: 'ไล่เส้นทางเงินพนันออนไลน์ผ่านบัญชีม้า KBANK/SCB เข้า บริษัท สยามโกลด์ฯ ก่อนแปลงเป็น Porsche และที่ดินเชียงใหม่',
    nodeIds: ['node_platform_ufa', 'node_mule_e', 'node_mule_f', 'node_shell_co', 'node_broker_h', 'node_asset_car', 'node_asset_land'],
    edgeIds: ['edge-5', 'edge-6', 'edge-9', 'edge-10', 'edge-14', 'edge-15', 'edge-18'],
    docSegmentIds: ['seg-mule', 'seg-shell', 'seg-asset-car', 'seg-asset-land'],
  },
  {
    id: 'trail_crypto',
    label: 'เส้นทาง 2: บัญชีม้า SCB ➔ Crypto Mixer ➔ แกนนำ',
    description: 'เส้นทางการฟอกเงินดิจิทัลแปลงเป็น USDT ผ่าน Mixer ก่อนส่งมอบ Private Key ให้ผู้ต้องหานิรนาม A และ B',
    nodeIds: ['node_platform_ufa', 'node_mule_f', 'node_asset_crypto', 'node_suspect_a', 'node_suspect_b'],
    edgeIds: ['edge-6', 'edge-20', 'edge-21', 'edge-22'],
    docSegmentIds: ['seg-mule', 'seg-asset-crypto'],
  },
  {
    id: 'trail_core_dense',
    label: 'เส้นทาง 3: จุดศูนย์กลางเครือข่าย (Dense Hubs)',
    description: 'แสดงความเชื่อมโยงระหว่างโหนดที่มีความหนาแน่นสูง (Degree ≥ 4) ซึ่งเป็นจุดยุทธศาสตร์ในการสืบสวน',
    nodeIds: ['node_suspect_a', 'node_suspect_b', 'node_mule_e', 'node_shell_co', 'node_broker_h'],
    edgeIds: ['edge-2', 'edge-9', 'edge-14', 'edge-16'],
    docSegmentIds: ['seg-core', 'seg-shell', 'seg-asset-car', 'seg-asset-land'],
  },
];

export function computeNodeDegrees(
  nodes: LaunderingNode[],
  edges: LaunderingEdge[]
): Record<string, number> {
  const degrees: Record<string, number> = {};
  for (const n of nodes) {
    degrees[n.id] = 0;
  }
  for (const e of edges) {
    if (degrees[e.source] !== undefined) degrees[e.source] += 1;
    if (degrees[e.target] !== undefined) degrees[e.target] += 1;
  }
  return degrees;
}

export function getDenseNodeIds(
  nodes: LaunderingNode[],
  edges: LaunderingEdge[],
  minDegree: number = DEFAULT_DENSE_DEGREE
): string[] {
  const degrees = computeNodeDegrees(nodes, edges);
  return nodes.filter((n) => (degrees[n.id] || 0) >= minDegree).map((n) => n.id);
}

export interface FilteredGraphResult {
  nodes: LaunderingNode[];
  edges: LaunderingEdge[];
  degrees: Record<string, number>;
  denseNodeIds: string[];
  activeGroupIds: EntityGroupId[];
}

export function filterLaunderingGraph(
  nodes: LaunderingNode[],
  edges: LaunderingEdge[],
  criteria: GraphFilterCriteria
): FilteredGraphResult {
  const fullDegrees = computeNodeDegrees(nodes, edges);
  const minDense = criteria.minDenseDegree ?? DEFAULT_DENSE_DEGREE;
  const fullDenseIds = new Set(
    nodes.filter((n) => (fullDegrees[n.id] || 0) >= minDense).map((n) => n.id)
  );

  const q = (criteria.searchQuery ?? '').trim().toLowerCase();

  let matchedNodes = nodes.filter((node) => {
    if (criteria.groupId && criteria.groupId !== 'all' && node.groupId !== criteria.groupId) {
      return false;
    }
    if (criteria.category && criteria.category !== 'all' && node.category !== criteria.category) {
      return false;
    }
    if (criteria.denseOnly && !fullDenseIds.has(node.id)) {
      return false;
    }
    if (q) {
      const haystack = `${node.label} ${node.shortLabel} ${node.role} ${node.riskNote} ${node.amountLabel}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const matchedNodeSet = new Set(matchedNodes.map((n) => n.id));

  let matchedEdges = edges.filter((edge) => {
    if (criteria.relationType && criteria.relationType !== 'all' && edge.relationType !== criteria.relationType) {
      return false;
    }
    return matchedNodeSet.has(edge.source) && matchedNodeSet.has(edge.target);
  });

  // If relationType filter is active without search/dense restrictions, prune isolated nodes that have no edges of that relation type
  if (criteria.relationType && criteria.relationType !== 'all') {
    const connectedIds = new Set<string>();
    for (const e of matchedEdges) {
      connectedIds.add(e.source);
      connectedIds.add(e.target);
    }
    matchedNodes = matchedNodes.filter((n) => connectedIds.has(n.id));
  }

  const activeGroupIds = Array.from(new Set(matchedNodes.map((n) => n.groupId)));

  return {
    nodes: matchedNodes,
    edges: matchedEdges,
    degrees: fullDegrees,
    denseNodeIds: matchedNodes.filter((n) => fullDenseIds.has(n.id)).map((n) => n.id),
    activeGroupIds,
  };
}

export function traceConnectedSubgraph(
  startNodeId: string,
  edges: LaunderingEdge[]
): { nodeIds: string[]; edgeIds: string[]; docSegmentIds: string[] } {
  const connectedNodeSet = new Set<string>([startNodeId]);
  const connectedEdgeSet = new Set<string>();
  const docSegSet = new Set<string>();

  for (const edge of edges) {
    if (edge.source === startNodeId || edge.target === startNodeId) {
      connectedEdgeSet.add(edge.id);
      connectedNodeSet.add(edge.source);
      connectedNodeSet.add(edge.target);
      for (const seg of edge.docSegmentIds) docSegSet.add(seg);
    }
  }

  return {
    nodeIds: Array.from(connectedNodeSet),
    edgeIds: Array.from(connectedEdgeSet),
    docSegmentIds: Array.from(docSegSet),
  };
}

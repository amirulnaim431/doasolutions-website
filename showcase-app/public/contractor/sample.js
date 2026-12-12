export const seed = {
  projects: [
    {id:'FF-104',name:'Meridian Logistics Annex',location:'Selangor · Demonstration site',phase:'Active',progress:64,budget:1250000,owner:'Demo Site Lead'},
    {id:'FF-112',name:'Orchard Link Refit',location:'Kuala Lumpur · Demonstration site',phase:'Active',progress:38,budget:610000,owner:'Demo Project Lead'},
    {id:'FF-118',name:'Northbank Service Yard',location:'Perak · Demonstration site',phase:'Planning',progress:12,budget:420000,owner:'Demo Planning Lead'}
  ],
  documents: [
    {id:'DRW-021',project:'FF-104',title:'Steel frame connection details',revision:'B',kind:'Drawing',date:'2026-12-10',status:'In review',note:'Updated splice plates for the loading bay frame. Confirm dimensions before issue.',history:[{revision:'A',date:'2026-12-04',status:'Approved',note:'Initial approval for coordination.'}]},
    {id:'DOC-024',project:'FF-104',title:'Concrete pour method statement',revision:'A',kind:'Method statement',date:'2026-12-06',status:'Approved',note:'Approved for the annex floor slab.',history:[]},
    {id:'DRW-029',project:'FF-112',title:'Ground floor demolition plan',revision:'A',kind:'Drawing',date:'2026-12-08',status:'Draft',note:'Coordination draft.',history:[]}
  ],
  diary: [
    {id:'LOG-031',project:'FF-104',title:'Loading bay frame set-out',date:'2026-12-11',weather:'Overcast',crew:18,progress:64,note:'Completed set-out for bays 1 to 4. Bay 5 remains open pending the steel delivery.',photo:true,status:'Submitted'},
    {id:'LOG-030',project:'FF-104',title:'Anchor bolt checks',date:'2026-12-10',weather:'Light rain',crew:14,progress:59,note:'Checked bolt locations before frame installation.',photo:false,status:'Submitted'}
  ],
  variations: [
    {id:'VO-006',project:'FF-104',title:'Additional trench drainage',date:'2026-12-11',amount:18500,reason:'Revised loading bay drainage route requires an added trench and grating.',status:'In review'},
    {id:'VO-004',project:'FF-112',title:'Reinforce ceiling access frame',date:'2026-12-07',amount:6400,reason:'Additional access framing requested at coordination review.',status:'Approved'}
  ],
  orders: [
    {id:'PO-032',project:'FF-104',title:'Loading bay anchor bolts',vendor:'Demo Steel Supply',date:'2026-12-10',item:'M24 anchor bolt assembly',unit:'sets',qty:100,rate:125,status:'Part received',receipts:[{ref:'DEMO-DO-201',date:'2026-12-11',qty:60,note:'Received and counted at the annex loading bay.'}]},
    {id:'PR-037',project:'FF-104',title:'Edge protection barriers',vendor:'Demo Safety Supply',date:'2026-12-12',item:'Temporary edge barrier',unit:'units',qty:24,rate:280,status:'Requested',receipts:[]},
    {id:'PO-026',project:'FF-112',title:'Site protection sheeting',vendor:'Demo Materials Supply',date:'2026-12-08',item:'Protection sheet',unit:'rolls',qty:30,rate:60,status:'Ordered',receipts:[]}
  ],
  claims: [
    {id:'CL-009',project:'FF-104',title:'Progress claim 03 · Frame works',date:'2026-12-12',amount:86000,status:'Submitted',payments:[]},
    {id:'CL-008',project:'FF-104',title:'Progress claim 02 · Foundations',date:'2026-12-01',amount:128000,status:'Part paid',payments:[{ref:'DEMO-PAY-054',date:'2026-12-08',amount:90000}]},
    {id:'CL-011',project:'FF-112',title:'Progress claim 01 · Mobilisation',date:'2026-12-10',amount:28000,status:'Draft',payments:[]}
  ]
};

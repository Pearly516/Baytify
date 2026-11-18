import React from 'react';
// Stylized top-down furniture illustrations, not product-specific 3D scans.
export default function FurnitureShape({product,photo=false}){
 const k=product.kind;
 return <div className={'furniture-shape '+k+(photo?' photo-shape':'')} style={{'--fabric':product.color}} aria-hidden="true">
 {k==='sofa'&&<><div className="sofa-back"/><div className="sofa-seat one"/><div className="sofa-seat two"/><div className="sofa-seat three"/><div className="sofa-arm left"/><div className="sofa-arm right"/></>}
 {k==='chair'&&<><div className="chair-back"/><div className="chair-seat"/><div className="chair-arm left"/><div className="chair-arm right"/></>}
 {k==='bed'&&<><div className="bed-head"/><div className="bed-mattress"/><div className="pillow left"/><div className="pillow right"/><div className="bed-throw"/></>}
 {k==='table'&&<><div className="table-top"/><div className="table-decoration"/></>}
 {k==='storage'&&<><div className="storage-frame"/><div className="storage-line"/><div className="storage-handle"/></>}
 {k==='lamp'&&<><div className="lamp-base"/><div className="lamp-shade"/></>}
 </div>
}

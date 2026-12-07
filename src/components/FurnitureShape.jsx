import React from 'react';
export default function FurnitureShape({product,photo=false,rotation=0}){const angle=((Math.round(rotation/30)*30)%360+360)%360;return <img draggable={false} className="furniture-render" src={`/furniture/${product.id}-${photo?angle:-1}.png`} alt=""/>}

// All stores, product names, prices and dimensions below are FICTIONAL demonstration data.
// Original rendered models of fictional products. w/d/h are the 3D models' real sizes in cm.
// seats = people a sofa or chair seats, sleeps = people a bed sleeps, serves = people a dining table seats; use = activities it suits.
export const brands=[
{id:'noura',name:'Noura Living',tag:'Soft, contemporary spaces',initial:'NL',color:'#e8d8c8'},
{id:'oak',name:'Oak & Olive',tag:'Warm natural essentials',initial:'O&O',color:'#d9e2d3'},
{id:'casa',name:'Casa Cairo',tag:'Everyday pieces, elevated',initial:'CC',color:'#dce5ed'},
{id:'atelier',name:'Atelier Nine',tag:'Thoughtful statement pieces',initial:'A9',color:'#eadde8'}
];
const photos={sofa:'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=900&q=85',sofa2:'https://images.unsplash.com/photo-1540574163026-643ea20ade25?w=900&q=85',chair:'https://images.unsplash.com/photo-1503602642458-232111445657?w=900&q=85',chair2:'https://images.unsplash.com/photo-1598300056393-4aac492f4344?w=900&q=85',table:'https://images.unsplash.com/photo-1499933374294-4584851497cc?w=900&q=85',coffee:'https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?w=900&q=85',bed:'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=900&q=85',bed2:'https://images.unsplash.com/photo-1505693314120-0d443867891c?w=900&q=85',dresser:'https://images.unsplash.com/photo-1595428774223-ef52624120d2?w=900&q=85',desk:'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?w=900&q=85',lamp:'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?w=900&q=85',shelf:'https://images.unsplash.com/photo-1594620302200-9a762244a156?w=900&q=85'};
export const products=[
{id:1,brand:'noura',name:'Luna Linen Sofa',category:'Sofas',price:18900,w:210,d:90,kind:'sofa',color:'#c6b5a5',image:'/furniture/1-0.png',style:'Modern',h:94,desc:'3-seat sofa, oatmeal beige linen, slim walnut legs',seats:3,use:['relax','guests']},
{id:2,brand:'noura',name:'Mira Lounge Chair',category:'Chairs',price:6200,w:80,d:80,kind:'chair',color:'#bca78f',image:'/furniture/2-0.png',style:'Modern',h:94,desc:'deep lounge armchair, warm taupe fabric',seats:1,use:['reading','relax']},
{id:3,brand:'noura',name:'Cloud Double Bed',category:'Beds',price:21400,w:170,d:210,kind:'bed',color:'#d4c7b9',image:'/furniture/3-0.png',style:'Minimal',h:116,desc:'upholstered double bed, soft greige fabric, padded headboard',sleeps:2,use:[]},
{id:4,brand:'oak',name:'Terra Coffee Table',category:'Tables',price:5800,w:110,d:60,kind:'table',color:'#a87d56',image:'/furniture/4-0.png',style:'Natural',h:42,desc:'oak coffee table, honey finish, dark legs',use:['relax','guests']},
{id:5,brand:'oak',name:'Willow Dining Table',category:'Tables',price:13800,w:165,d:90,kind:'table',color:'#b9946f',image:'/furniture/5-0.png',style:'Natural',h:73,desc:'6-seat dining table, light oak',serves:6,use:['dining','guests']},
{id:6,brand:'oak',name:'Ashwood Bookcase',category:'Storage',price:7900,w:90,d:38,kind:'storage',color:'#bca083',image:'/furniture/6-0.png',style:'Natural',h:168,desc:'tall open bookcase, natural ash wood',use:['reading','work']},
{id:7,brand:'casa',name:'Dune Compact Sofa',category:'Sofas',price:13900,w:165,d:82,kind:'sofa',color:'#b5c1b3',image:'/furniture/7-0.png',style:'Minimal',h:94,desc:'compact 2-seat sofa, sage green fabric',seats:2,use:['relax']},
{id:8,brand:'casa',name:'Aria Side Chair',category:'Chairs',price:3900,w:65,d:68,kind:'chair',color:'#a8b8bb',image:'/furniture/8-0.png',style:'Minimal',h:94,desc:'compact armchair, dusty blue-grey fabric',seats:1,use:['reading','guests']},
{id:9,brand:'casa',name:'Nova Writing Desk',category:'Tables',price:7200,w:120,d:60,kind:'table',color:'#b4a18e',image:'/furniture/9-0.png',style:'Modern',h:73,desc:'writing desk, light walnut top, dark legs',use:['work']},
{id:10,brand:'atelier',name:'Haven Accent Sofa',category:'Sofas',price:26500,w:225,d:95,kind:'sofa',color:'#bda3a6',image:'/furniture/10-0.png',style:'Luxury',h:94,desc:'statement 3-seat sofa, blush mauve fabric',seats:3,use:['relax','guests']},
{id:11,brand:'atelier',name:'Sienna Bed Frame',category:'Beds',price:28900,w:180,d:215,kind:'bed',color:'#c3b4ab',image:'/furniture/11-0.png',style:'Luxury',h:116,desc:'king bed frame, warm taupe upholstery',sleeps:2,use:[]},
{id:12,brand:'atelier',name:'Forma Storage Unit',category:'Storage',price:11900,w:140,d:48,kind:'storage',color:'#a99989',image:'/furniture/12-0.png',style:'Luxury',h:88,desc:'low sideboard with drawers, smoked oak',use:['relax','dining']},
{id:13,brand:'noura',name:'Glow Floor Lamp',category:'Lighting',price:2900,w:42,d:42,kind:'lamp',color:'#c8a67a',image:'/furniture/13-0.png',style:'Modern',h:154,desc:'floor lamp, linen shade, dark bronze stand',use:['reading','relax']},
{id:14,brand:'oak',name:'Cedar Accent Chair',category:'Chairs',price:4800,w:72,d:72,kind:'chair',color:'#b99b77',image:'/furniture/14-0.png',style:'Natural',h:94,desc:'accent armchair, camel fabric, oak legs',seats:1,use:['reading','guests']},
{id:15,brand:'casa',name:'Urban Single Bed',category:'Beds',price:11900,w:105,d:205,kind:'bed',color:'#aab4ac',image:'/furniture/15-0.png',style:'Minimal',h:116,desc:'single bed, sage grey upholstery',sleeps:1,use:[]},
{id:16,brand:'atelier',name:'Halo Coffee Table',category:'Tables',price:8400,w:105,d:65,kind:'table',color:'#a18c80',image:'/furniture/16-0.png',style:'Luxury',h:42,desc:'coffee table, smoked mocha wood, dark legs',use:['relax','guests']},
{id:17,brand:'noura',name:'Sora Dining Chair',category:'Chairs',price:2400,w:46,d:52,kind:'dining',color:'#c9b49a',image:'/furniture/17-0.png',style:'Modern',h:90,desc:'upholstered dining chair, warm beige seat, walnut frame',seats:1,use:['dining']}
];
export const money=n=>new Intl.NumberFormat('en-EG',{style:'currency',currency:'EGP',maximumFractionDigits:0}).format(n);
export const brandName=id=>brands.find(b=>b.id===id)?.name||id;

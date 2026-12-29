// Six original schematic relief tiles. The printed names, not color, identify them.
export const colors={
  RIDGE:['#d7e4f3','#819fcf','#4a70ae','#264979'],
  DELTA:['#cce7df','#81c4ad','#489983','#206e63'],
  DUNE:['#ffe6b8','#f6bd6c','#dc8b39','#a35524'],
  CONE:['#ffddcc','#f79d76','#dd6447','#a73a2a'],
  LAKE:['#d6edf0','#84c5d6','#4295b6','#206384'],
  FOLD:['#e8dff2','#b8a2d3','#8872aa','#59477f']
};
export function relief(id) {
  const c=colors[id];
  if(!c) return '';
  const path=(d,fill)=>'<path fill="'+fill+'" d="'+d+'"/>';
  const line=(d,ink='#fff',width=1)=>'<path d="'+d+'" fill="none" stroke="'+ink+
    '" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"/>';
  const cut=d=>path(d+'V94H-4Z',c[2]);
  let art='';
  if(id==='RIDGE'){
    art+=path('M-3 60 32 29 53 38 88 5 124 38 142 31 169 58V94H-3Z',c[1]);
    art+=path('M-3 76 33 40 59 51 87 19 130 53 149 46 169 62V94H-3Z',c[2]);
    art+=path('M-3 91 35 51 62 65 85 31 134 68 162 60 169 94Z',c[3]);
    for (let j=0;j<3;j++) art+=line('M-5 '+(66+j*13)+' L33 '+(35+j*11)+' 57 '+(44+j*13)+' 87 '+(12+j*13)+' 131 '+(45+j*14)+' 149 '+(39+j*13)+' 168 '+(57+j*14),'#f8fbff',1.35);
    art+=line('M87 10 86 27 77 61 50 94',c[0],1.6);
  } else if(id==='DELTA'){
    art+=cut('M-4 42Q20 49 30 31T68 21Q86 28 116 23T168 40');
    art+=path('M-2 74Q46 51 77 59T168 54V94H-2Z',c[3]);
    for(const d of ['M64 -4C58 22 89 25 87 42S69 70 62 98',
      'M84 30Q71 36 53 45T0 61','M56 44Q46 78 27 92',
      'M86 42Q114 57 123 40T170 36','M89 46Q91 59 115 73T158 94',
      'M81 58Q88 78 88 97']) {
      art+=line(d,c[1],9);art+=line(d,'#f4fcf7',3.3);
    }
  } else if(id==='DUNE'){
    for(let j=0;j<4;j++){
      const y=20+j*17;
      const d='M-4 '+y+' C38 '+(y-40)+' 75 '+(y+36)+' 119 '+(y+2)+' Q146 '+(y-19)+' 168 '+(y-5);
      art+=path(d+' V96 H-4Z',c[Math.min(3,j+1)]);
      art+=line(d,'#fff4d9',1.8);
      art+=line('M-4 '+(y+7)+' C43 '+(y-30)+' 69 '+(y+43)+' 120 '+(y+10)+' Q146 '+(y-12)+' 168 '+(y+2),'#ffe9b6',.95);
    }
  } else if(id==='CONE'){
    for(let j=0;j<=7;j++){
      const rx=74-9*j, ry=30-3.65*j;
      art+='<ellipse cx="'+(80+j*1.2)+'" cy="'+(56-j*5.5)+'" rx="'+rx+'" ry="'+ry+
        '" fill="'+c[Math.min(3,1+Math.floor(j/3))]+'" stroke="#fff0df" stroke-width="1.5"/>';
    }
  } else if(id==='LAKE'){
    const d='M17 43C7 28 42 29 54 17S82 7 97 21 145 15 149 35 126 49 113 68 70 76 64 68 57 58 42 61 31 52 17 43Z';
    for(let j=0;j<5;j++){
      const scale=1.25-.21*j;
      art+='<g transform="translate(80 45) scale('+scale+') translate(-80 -45)">'+
        path(d,c[Math.min(3,1+Math.floor(j/1.6))])+line(d,'#f3ffff',1.8)+'</g>';
    }
  } else {
    for(let i=0;i<8;i++){
      const y=10+i*12;
      const d='M-10 '+y+' Q14 '+(y-34)+' 38 '+y+' T88 '+y+' T138 '+y+' T188 '+y;
      art+=path(d+' V112H-10Z',c[i%3+1]);
      art+=line(d,'#fcf5ff',1.3);
    }
  }
  return '<svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 88" preserveAspectRatio="xMidYMid slice" overflow="hidden">'+
    '<rect width="160" height="88" fill="'+c[0]+'"/>'+art+'</svg>';
}

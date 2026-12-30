(() => {
"use strict";
const bounds=[[-13.001820898004121,93],[8.00185061070484,143]];
const map=L.map("geoMap",{maxZoom:9,minZoom:2,zoomSnap:.25,zoomDelta:.5,scrollWheelZoom:false,maxBounds:L.latLngBounds(bounds).pad(.65),maxBoundsViscosity:.9,attributionControl:true}).fitBounds(bounds,{padding:[10,10]});
map.createPane("natural").style.zIndex=200;
map.createPane("reference").style.zIndex=201;
map.createPane("thematic").style.zIndex=400;
const natural=L.imageOverlay("assets/geographic/base.png",bounds,{pane:"natural",attribution:"Natural Earth (public domain)"}).addTo(map);
const overlay=L.imageOverlay("assets/geographic/2024.png",bounds,{pane:"thematic",opacity:.85,attribution:"BPS · BIG · QGIS"}).addTo(map);
let online;
const status=document.querySelector("#geoStatus");
const legends={
share:[["#E8F4EE","0–1%"],["#B9DED1",">1–3%"],["#76BAB1",">3–5%"],["#398C8E",">5–10%"],["#125465",">10%"],["#D0D4D7","Outside fixed cohort"]],
change:[["#A54B55","≤ −2 pp"],["#E5A9A2",">−2 to <0 pp"],["#F3F2EA","0 pp"],["#A7DAD1",">0 to <2 pp"],["#176B76","≥2 pp"],["#D0D4D7","Outside fixed cohort"]],
quality:[["#137785","Unflagged all three years"],["#DFB15C","Eligible with quality note"],["#D0D4D7","Outside fixed cohort"]]
};
function legend(key){let c=document.querySelector("#geoLegend");c.replaceChildren();for(const [color,label] of legends[legends[key]?key:"share"]){const span=document.createElement("span"),swatch=document.createElement("i");swatch.style.backgroundColor=color;span.append(swatch,document.createTextNode(label));c.append(span)}}
legend("share");
document.querySelector("#geoTheme").addEventListener("change",e=>{overlay.setUrl("assets/geographic/"+e.target.value+".png");legend(e.target.value);styleMarkers()});
document.querySelector("#geoOpacity").addEventListener("input",e=>{overlay.setOpacity(+e.target.value/100);document.querySelector("#geoOpacityValue").textContent=e.target.value+"%"});
document.querySelector("#geoReset").onclick=()=>map.fitBounds(bounds,{padding:[10,10]});
function selectBase(name){if(name==="natural"){if(online)map.removeLayer(online);status.textContent="Natural Earth context · QGIS raster overlay. Select a verified representative marker to inspect coordinates.";return;}
 status.textContent="Loading the online OpenStreetMap Standard reference layer…";
 if(!online){
  online=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{pane:"reference",maxZoom:9,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'});
  let tileErrors=0;
  online.on("tileload",()=>{if(map.hasLayer(online))status.textContent="OpenStreetMap Standard online · QGIS raster overlay."});
  online.on("tileerror",()=>{if(map.hasLayer(online)){tileErrors++;if(tileErrors>=2){map.removeLayer(online);document.querySelector("#geoBase").value="natural";status.textContent="Online reference tiles unavailable; Natural Earth fallback is active.";tileErrors=0;}}});
 }
 online.addTo(map);
}
document.querySelector("#geoBase").addEventListener("change",e=>selectBase(e.target.value));
L.control.scale({imperial:false,maxWidth:120}).addTo(map);
const sl=document.querySelector("#geoProvince");
const groups=L.layerGroup().addTo(map),markers=new Map(),rows=new Map(provinces.map(p=>[p.province,p]));
const scope=document.querySelector("#geoMarkerScope");
const pointStyle={radius:6,weight:1.8,color:"#173d3b",fillColor:"#123e3b",fillOpacity:.96,opacity:1};
function markerColor(p,theme){
 if(theme==="quality")return p.strict?"#137785":"#DFB15C";
 if(theme==="change"){const v=p.change_pp_2022_2024;return v<=-2?"#A54B55":v<0?"#E5A9A2":v===0?"#F3F2EA":v<2?"#A7DAD1":"#176B76";}
 const v=p["pct_"+theme];return v<=1?"#E8F4EE":v<=3?"#B9DED1":v<=5?"#76BAB1":v<=10?"#398C8E":"#125465";
}
function themeText(p,theme){return theme==="quality"?(p.strict?"Strict cohort":"Broad only · quality note"):theme==="change"?"Change 2022–24: "+p.change_pp_2022_2024.toFixed(2)+" pp":theme+" share: "+p["pct_"+theme].toFixed(2)+"%"}
function styleMarkers(){const theme=document.querySelector("#geoTheme").value;for(const {marker,p} of markers.values()){marker.setStyle({fillColor:markerColor(p,theme)});marker.setTooltipContent(p.province+" · "+themeText(p,theme))}}
function summary(p,q){return p.province+": 2022 "+p.pct_2022.toFixed(2)+"%; 2023 "+p.pct_2023.toFixed(2)+"%; 2024 "+p.pct_2024.toFixed(2)+"%; change "+p.change_pp_2022_2024.toFixed(2)+" pp. "+(p.strict?"Unflagged throughout all three years.":"Eligible with quality note.")+" Representative point: "+q.lat.toFixed(6)+"°, "+q.lon.toFixed(6)+"° (WGS84). Not a hotel location."}
function popupWidth(){return Math.max(150,Math.min(300,map.getSize().x-110))}
function popup(p,q){const el=document.createElement("div");const title=document.createElement("strong");title.textContent=p.province;el.append(title);
 for(const t of ["2022: "+p.pct_2022.toFixed(2)+"% · 2023: "+p.pct_2023.toFixed(2)+"%","2024: "+p.pct_2024.toFixed(2)+"% · Change: "+p.change_pp_2022_2024.toFixed(2)+" pp","WGS84: "+q.lat.toFixed(6)+"°, "+q.lon.toFixed(6)+"°",p.strict?"Unflagged throughout all three years.":"Eligible with quality note.","Representative province marker — not a hotel location.","Source: BPS 2023–2025 editions; BIG display polygon, QGIS point-on-surface."]){const d=document.createElement("div");d.textContent=t;el.append(d)}return el}
for(const q of provincePoints){const p=rows.get(q.province);if(!p)continue;
 const marker=L.circleMarker([q.lat,q.lon],pointStyle).bindTooltip(p.province,{direction:"top",offset:[0,-5]}).bindPopup(popup(p,q),{maxWidth:popupWidth(),minWidth:140,autoPan:true,autoPanPaddingTopLeft:L.point(50,14),autoPanPaddingBottomRight:L.point(14,34),keepInView:true});
 marker.on("click",()=>{sl.value=p.province;document.querySelector("#geoStats").textContent=summary(p,q);status.textContent="Verified representative point · "+p.province+" · not an accommodation location."});
 markers.set(p.province,{marker,p,q});
}
function filterMarkers(){groups.clearLayers();for(const {marker,p} of markers.values()){if(scope.value==="all"||(scope.value==="strict"&&p.strict))groups.addLayer(marker)}}
filterMarkers();styleMarkers();scope.addEventListener("change",()=>{map.closePopup();filterMarkers();status.textContent=scope.value==="none"?"Representative points hidden. The thematic layer is unchanged.":groups.getLayers().length+" verified representative province points displayed."});
for(const p of [...provinces].sort((a,b)=>a.province.localeCompare(b.province))){const o=document.createElement("option");o.value=p.province;o.textContent=p.province;sl.append(o)}
sl.addEventListener("change",()=>{const item=markers.get(sl.value);if(!item){document.querySelector("#geoStats").textContent="Select a marker or province to compare 2022, 2023 and 2024 shares.";return;}
 const {marker,p,q}=item;if(!groups.hasLayer(marker)){scope.value="all";filterMarkers()}document.querySelector("#geoStats").textContent=summary(p,q);map.closePopup();map.setView([q.lat,q.lon],Math.max(map.getZoom(),6),{animate:false});marker.openPopup();status.textContent="Verified representative point · "+p.province+" · not an accommodation location.";});
map.on("resize",()=>{for(const {marker} of markers.values()){const pop=marker.getPopup();pop.options.maxWidth=popupWidth();if(map._popup===pop)pop.update()}});
window.geoMapQA={map,overlay,natural,bounds,markers,groups,get online(){return online}};
})();

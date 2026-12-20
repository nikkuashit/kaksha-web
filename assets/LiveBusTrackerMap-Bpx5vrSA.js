import{r as d,j as e}from"./vendor-react-DF1G7CzL.js";import{i as j}from"./index-Cd8p2dMy.js";import{L as r,M as b,T as w,a as m,P as x,b as h,u as v}from"./vendor-maps-CwzQfDI2.js";import{B as N}from"./bus-Ba1y368M.js";import{M as y}from"./map-pin-BT0nHOG4.js";import"./vendor-tanstack-DU4W5ZxV.js";import"./vendor-recharts-DE_2z6RS.js";import"./vendor-visx-iPwl9Dvw.js";import"./vendor-radix-CQYAIhOj.js";import"./vendor-i18n-CtM-UXtK.js";import"./vendor-forms-DQgq5-qc.js";delete r.Icon.Default.prototype._getIconUrl;r.Icon.Default.mergeOptions({iconRetinaUrl:"https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",iconUrl:"https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",shadowUrl:"https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png"});const S=()=>r.divIcon({html:`
      <div style="
        width: 40px;
        height: 40px;
        background: linear-gradient(135deg, #22c55e 0%, #16a34a 100%);
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        box-shadow: 0 4px 12px rgba(34, 197, 94, 0.4);
        border: 3px solid white;
        animation: pulse 2s infinite;
      ">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
          <path d="M3 6v13h18V6H3z"/>
          <path d="M5 9h14"/>
          <path d="M7 19v2"/>
          <path d="M17 19v2"/>
        </svg>
      </div>
      <style>
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
      </style>
    `,className:"bus-marker",iconSize:[40,40],iconAnchor:[20,20]}),k=(t=!1)=>r.divIcon({html:`
      <div style="
        width: 24px;
        height: 24px;
        background: ${t?"#3b82f6":"#6b7280"};
        border-radius: 50%;
        border: 2px solid white;
        box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
      ">
      </div>
    `,className:"stop-marker",iconSize:[24,24],iconAnchor:[12,12]});function M({center:t}){const a=v();return d.useEffect(()=>{a.setView(t,a.getZoom())},[t,a]),null}function C({busLocation:t,stops:a,routePath:n,studentStop:l,className:u,onMarkerClick:g}){const[o,f]=d.useState(null),i=[t.latitude,t.longitude],c=l?[l.latitude,l.longitude]:null;return d.useEffect(()=>{if(!o)return;const s=r.latLngBounds([]);s.extend(i),a.forEach(p=>{s.extend([p.latitude,p.longitude])}),s.isValid()&&o.fitBounds(s,{padding:[50,50]})},[o,i,a]),e.jsxs("div",{className:u,children:[e.jsxs(b,{center:i,zoom:13,scrollWheelZoom:!0,className:"h-full w-full rounded-lg",ref:f,children:[e.jsx(w,{attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',url:"https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"}),e.jsx(M,{center:i}),e.jsx(m,{position:i,icon:S(),children:e.jsx(x,{children:e.jsxs("div",{className:"p-2",children:[e.jsxs("div",{className:"flex items-center gap-2 mb-1",children:[e.jsx(N,{className:"w-4 h-4 text-green-600"}),e.jsx("span",{className:"font-semibold",children:"School Bus"})]}),e.jsxs("p",{className:"text-xs text-gray-600",children:["Last updated: ",new Date(t.lastUpdate).toLocaleTimeString(j())]}),t.speed&&e.jsxs("p",{className:"text-xs text-gray-600",children:["Speed: ",t.speed.toFixed(1)," km/h"]})]})})}),n&&n.length>0&&e.jsx(h,{positions:n,pathOptions:{color:"#22c55e",weight:4,opacity:.6}}),a.map(s=>e.jsx(m,{position:[s.latitude,s.longitude],icon:k(s.isStudentStop),eventHandlers:{click:()=>g?.(s.id)},children:e.jsx(x,{children:e.jsxs("div",{className:"p-2",children:[e.jsxs("div",{className:"flex items-center gap-2 mb-1",children:[e.jsx(y,{className:"w-4 h-4 text-gray-600"}),e.jsx("span",{className:"font-semibold",children:s.name})]}),s.isStudentStop&&e.jsx("p",{className:"text-xs text-blue-600 font-medium mb-1",children:"Your Stop"}),e.jsxs("p",{className:"text-xs text-gray-600",children:["Stop #",s.sequence]}),s.etaRange&&s.status==="pending"&&e.jsxs("p",{className:"text-xs text-gray-600",children:["ETA: ",s.etaRange]}),s.status==="completed"&&e.jsx("p",{className:"text-xs text-green-600 font-medium",children:"Completed"}),s.status==="current"&&e.jsx("p",{className:"text-xs text-blue-600 font-medium",children:"Current Stop"})]})})},s.id)),c&&e.jsx(h,{positions:[i,c],pathOptions:{color:"#3b82f6",weight:2,opacity:.6,dashArray:"10, 10"}})]}),e.jsx("div",{className:"absolute bottom-4 left-4 bg-white rounded-lg shadow-lg p-3 z-[1000]",children:e.jsxs("div",{className:"space-y-2 text-xs",children:[e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("div",{className:"w-4 h-4 bg-green-500 rounded-full border-2 border-white"}),e.jsx("span",{children:"Bus Location"})]}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("div",{className:"w-3 h-3 bg-blue-500 rounded-full border border-white"}),e.jsx("span",{children:"Your Stop"})]}),e.jsxs("div",{className:"flex items-center gap-2",children:[e.jsx("div",{className:"w-3 h-3 bg-gray-500 rounded-full border border-white"}),e.jsx("span",{children:"Other Stops"})]})]})})]})}export{C as LiveBusTrackerMap};

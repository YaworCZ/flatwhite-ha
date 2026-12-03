import {el,icon,moreInfo,type Hass} from './types';
import css from './household.css' with {type:'text'};

export interface HouseholdConfig {
  title?:string;
  language?:'en'|'cs';
  security?:string;
  outside?:string;
  nameday?:string;
  temperatures?:{entity:string;name:string}[];
  cameras?:{entity:string;name:string}[];
  doors?:{entity:string;name:string}[];
  transit_url?:string;
  waste?:string;
  warnings?:string;
  transit?:string;
}

/** Compact home-specific glance panel for entities that do not belong to an appliance card. */
export class FlatwhiteHouseholdCard extends HTMLElement {
  private root=this.attachShadow({mode:'open'});
  private config:HouseholdConfig={};
  private hassData?:Hass;
  setConfig(config:HouseholdConfig){this.config={...config};this.render();}
  set hass(value:Hass){this.hassData=value;this.render();}
  private label(key:string){const cs:Record<string,string>={Security:'Zabezpečení',Outside:'Venku',Nameday:'Jmeniny',Warnings:'Varování',Transit:'Doprava',Temperatures:'Teploty',this.label('Waste collection'):'Odvoz odpadu',Cameras:'Kamery',Doors:'Dveře',this.label('Public transport'):'Odjezdy'};return this.config.language==='cs'?cs[key]||key:key;}
  private state(id?:string){return id?this.hassData?.states[id]:undefined;}
  private value(id?:string){const e=this.state(id);return e?.state&& !['unknown','unavailable'].includes(e.state)?e.state:undefined;}
  private addEntity(parent:HTMLElement,name:string,id:string,glyph:string,format?:(state:string,attrs:Record<string,any>)=>string){
    const entity=this.state(id);if(!entity)return;
    const item=el('button','metric');item.type='button';item.setAttribute('aria-label',name);item.addEventListener('click',()=>moreInfo(this,id));
    const badge=el('span','metric-icon');badge.append(icon(glyph));const copy=el('span','metric-copy');copy.append(el('span','metric-name',name));
    const raw=this.value(id);const text=raw?format?format(raw,entity.attributes):raw:'Unavailable';copy.append(el('span','metric-value',text));item.append(badge,copy);parent.append(item);
  }
  private render(){
    if(!this.hassData)return;
    const style=el('style');style.textContent=css;const card=el('section','household');const head=el('header','household-head');head.append(el('h2','',this.config.title||this.label('At home')));card.append(head);
    const status=el('div','status-grid');
    this.addEntity(status,this.label('Security'),this.config.security||'','mdi:shield-home-outline',(s)=>s.replace(/_/g,' '));
    this.addEntity(status,this.label('Outside'),this.config.outside||'','mdi:thermometer',(s,a)=>`${s} ${a.unit_of_measurement||'°'}`);
    this.addEntity(status,this.label('Nameday'),this.config.nameday||'','mdi:cake-variant-outline');
    this.addEntity(status,this.label('Warnings'),this.config.warnings||'','mdi:weather-cloudy-alert',(s,a)=>String(a.summary||s));
    this.addEntity(status,this.label('Transit'),this.config.transit||'','mdi:train',(s,a)=>String(a.summary||s));
    if(status.childElementCount)card.append(status);
    const temps=(this.config.temperatures||[]).filter(t=>this.state(t.entity));
    if(temps.length){const section=el('section','household-section');section.append(el('h3','',this.label('Temperatures')));const grid=el('div','temperature-grid');for(const t of temps)this.addEntity(grid,t.name,t.entity,'mdi:thermometer',(s,a)=>`${s} ${a.unit_of_measurement||'°C'}`);section.append(grid);card.append(section);}
    const waste=this.state(this.config.waste);const events=waste?.attributes?.events;
    if(waste){const section=el('section','household-section');section.append(el('h3','',this.label('Waste collection')));const list=el('div','waste-list');const items=Array.isArray(events)?events.slice(0,5):[this.value(this.config.waste)||'Unavailable'];for(const event of items)list.append(el('span','waste-item',String(event)));section.append(list);section.addEventListener('click',()=>moreInfo(this,this.config.waste!));card.append(section);}
    const doors=(this.config.doors||[]).filter(d=>this.state(d.entity));
    if(doors.length){const section=el('section','household-section');section.append(el('h3','',this.label('Doors')));const grid=el('div','temperature-grid');for(const d of doors){const entity=this.state(d.entity)!;const tile=el('button','metric door-metric');tile.type='button';tile.addEventListener('click',()=>moreInfo(this,d.entity));const badge=el('span','metric-icon');badge.append(icon('mdi:door'));const copy=el('span','metric-copy');copy.append(el('span','metric-name',d.name));copy.append(el('span','metric-value',entity.state==='unavailable'||entity.state==='unknown'?'Unavailable':entity.state==='on'?'Open':'Closed'));tile.append(badge,copy);grid.append(tile);}section.append(grid);card.append(section);}
    if(this.config.transit_url){const section=el('section','household-section transit-section');section.append(el('h3','',this.label('Public transport')));const frame=el('iframe');frame.src=this.config.transit_url;frame.title='Public transport departures';frame.loading='lazy';section.append(frame);card.append(section);}
    const cameras=(this.config.cameras||[]).filter(c=>this.state(c.entity));
    if(cameras.length){const section=el('section','household-section');section.append(el('h3','',this.label('Cameras')));const grid=el('div','camera-grid');for(const c of cameras){const state=this.state(c.entity)!;const tile=el('button','camera-tile');tile.type='button';tile.setAttribute('aria-label',`Open ${c.name} camera`);tile.addEventListener('click',()=>moreInfo(this,c.entity));const picture=state.attributes.entity_picture;if(typeof picture==='string'){const img=el('img');img.src=picture;img.alt='';tile.append(img);}else{const placeholder=el('span','camera-placeholder');placeholder.append(icon('mdi:cctv'));tile.append(placeholder);}tile.append(el('span','camera-name',c.name));grid.append(tile);}section.append(grid);card.append(section);}
    this.root.replaceChildren(style,card);
  }
}

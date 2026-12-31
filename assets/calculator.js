(function () {
  'use strict';

  function parseNumber(raw) {
    if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
    const s = raw == null ? '' : String(raw).trim();
    if (s === '') return null;
    if (!/^-?(\d+(\.\d+)?|\.\d+)$/.test(s) && !/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) return NaN;
    const n = Number(s.replace(/,/g, ''));
    return Number.isFinite(n) ? n : NaN;
  }

  // Acklam approximation of the inverse standard normal distribution.
  function inverseNormal(p) {
    if (!(p > 0 && p < 1)) return NaN;
    const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
    const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155288572, 1];
    const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416, 1];
    if (p < 0.02425 || p > 0.97575) {
      const q = Math.sqrt(-2 * Math.log(p < 0.02425 ? p : 1 - p));
      const x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
      return p < 0.02425 ? x : -x;
    }
    const q = p - 0.5, r = q * q;
    return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }

  function read(raw, label, optional) {
    const n = parseNumber(raw);
    if (n === null) {
      if (optional) return 0;
      throw new Error('Enter ' + label.toLowerCase() + '.');
    }
    if (!Number.isFinite(n)) throw new Error(label + ' must be a valid number. Use a decimal point, and commas only as thousands separators.');
    if (n < 0) throw new Error(label + ' cannot be negative.');
    return n;
  }

  function roundMoney(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }

  function urgency(copq, input, defects) {
    const reasons = [];
    if (input.safety) reasons.push('Safety or regulatory impact.');
    if (input.lineDown) reasons.push('The defect stopped the line or could stop it.');
    if (input.repeat) reasons.push('The same defect repeated within 90 days.');
    if (copq >= 25000) reasons.push('Estimated COPQ is $25,000 or more.');
    else if (copq >= 5000) reasons.push('Estimated COPQ is $5,000 or more.');
    let id;
    if (input.safety || input.lineDown || copq >= 25000 || (input.repeat && copq >= 5000)) id = 'formal';
    else if (input.repeat || copq >= 5000) id = 'scar';
    else if (defects === 0 && copq === 0) id = 'none';
    else id = 'informal';

    const clock = [['Containment', '24 hours'], ['Root cause', '14 days'], ['Verification', '30 days']];
    const options = {
      formal: ['Formal 8D + containment', 'Open a formal 8D and contain suspect stock now. Ask for evidence of both the occurrence cause and the escape cause.', clock],
      scar: ['Standard SCAR', 'Issue a supplier corrective action request covering containment, root cause, and corrective action.', clock],
      informal: ['Informal alert', 'Notify the supplier, record the nonconformance, and watch later receipts for the same defect.', [['Acknowledgment', '2 business days'], ['Correction confirmation', '5 business days'], ['If repeated', 'Open a SCAR']]],
      none: ['No action indicated', 'No defects or escalation conditions were entered. Continue your normal receiving inspection.', []]
    };
    return {id: id, title: options[id][0], text: options[id][1], sla: options[id][2], reasons: reasons};
  }

  function calculate(input) {
    try {
      const defects = read(input.defects, 'Defect count');
      const units = read(input.units, 'Units received');
      const opportunities = parseNumber(input.opportunities) === null ? 1 : read(input.opportunities, 'Opportunities per unit');
      const cost = read(input.cost, 'Cost per defect');
      const extra = read(input.extra, 'Additional incident costs', true);
      if (units === 0) throw new Error('Units received must be greater than zero.');
      if (![defects, units, opportunities].every(Number.isSafeInteger)) throw new Error('Defects, units received, and opportunities per unit must be whole numbers.');
      if (opportunities < 1) throw new Error('Opportunities per unit must be at least 1.');
      if (opportunities === 1 && defects > units) throw new Error('Defective units cannot exceed units received when there is one opportunity per unit.');
      if (!Number.isSafeInteger(units * opportunities)) throw new Error('The total number of opportunities is too large.');
      if (defects > units * opportunities) throw new Error('Defect count cannot exceed units received multiplied by opportunities per unit.');

      const fraction = defects / (units * opportunities);
      const ppm = defects / units * 1000000;
      let longTermZ = null, sigma = null;
      let sigmaNote = 'Standard 1.5σ shift';
      if (fraction === 0) sigmaNote = 'Undefined: no defects observed';
      else if (fraction >= 1) sigmaNote = 'Undefined when every opportunity is defective';
      else {
        longTermZ = fraction < 0.5 ? -inverseNormal(fraction) : inverseNormal(1 - fraction);
        sigma = longTermZ + 1.5;
      }
      const directCost = defects * cost;
      const copq = roundMoney(directCost + extra);
      if (!Number.isFinite(copq) || copq > 1e15) throw new Error('The cost estimate is too large.');
      const tier = ppm < 100 ? 'Under 100 PPM' : ppm < 500 ? '100 to under 500 PPM' : ppm <= 2500 ? '500 to 2,500 PPM' : 'Over 2,500 PPM';
      return {
        ok: true, defects, units, opportunities, ppm,
        defectRate: defects / units * 100,
        yieldPct: opportunities === 1 ? (units - defects) / units * 100 : null,
        dpmo: fraction * 1000000, longTermZ, sigma, sigmaNote,
        directCost, extra, copq, tier,
        action: urgency(copq, input, defects)
      };
    } catch (e) { return {ok: false, error: e.message}; }
  }

  const detailDefaults = {scrapQty:'40', unitCost:'18.50', reworkHours:'6.5', laborRate:'62', sorting:'1250', freight:'380', lineMinutes:'45', lineRate:'85', incidents:'6'};
  function detail(input) {
    try {
      const labels = {scrapQty:'Scrap quantity', unitCost:'Unit cost', reworkHours:'Rework hours', laborRate:'Labor rate', sorting:'Sorting cost', freight:'Expedited freight', lineMinutes:'Line-down minutes', lineRate:'Line-down cost per minute', incidents:'Incidents per year'};
      const v = {};
      Object.keys(labels).forEach(function(k) { v[k] = read(input[k], labels[k], true); });
      const drivers = {Scrap:v.scrapQty*v.unitCost, Rework:v.reworkHours*v.laborRate, 'Sorting / containment':v.sorting, 'Expedited freight':v.freight, 'Line down':v.lineMinutes*v.lineRate};
      const total = roundMoney(Object.values(drivers).reduce(function(a,b){return a+b;},0));
      const inc = parseNumber(input.incidents);
      const annualized = total * (inc === null ? 1 : inc);
      if (!Number.isFinite(total) || !Number.isFinite(annualized) || Math.max(total, annualized) > 1e15) throw new Error('The cost estimate is too large.');
      return {ok:true, drivers, total, annualized};
    } catch(e) {return {ok:false,error:e.message};}
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = {calculate, detail, inverseNormal};
  if (typeof document === 'undefined') return;
  const $ = function(id){return document.getElementById(id);};
  const set = function(id,value){$(id).textContent=value;};
  function num(n, digits) {
    if (n !== 0 && Math.abs(n) < 0.001) return n.toPrecision(3);
    return new Intl.NumberFormat('en-US',{maximumFractionDigits:digits === undefined ? 2 : digits}).format(n);
  }
  function money(n){return new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n);}
  function pct(n){return n !== 0 && n < 0.0001 ? n.toPrecision(3)+'%' : num(n,4)+'%';}
  const form = $('ppm-form');
  if (!form) return;
  let summary = '', detailResult = null, timer;

  function updateDetail() {
    const input = {};
    Object.keys(detailDefaults).forEach(function(k){input[k]=$('d-'+k).value;});
    detailResult = detail(input);
    set('detail-error', detailResult.ok ? '' : detailResult.error);
    $('use-detail').disabled = !detailResult.ok;
    const list = $('detail-breakdown');
    list.replaceChildren();
    set('detail-total', detailResult.ok ? money(detailResult.total) : '—');
    set('detail-annual', detailResult.ok ? money(detailResult.annualized) : '—');
    if (detailResult.ok) Object.keys(detailResult.drivers).forEach(function(k){
      const li=document.createElement('li');
      const amount=detailResult.drivers[k];
      li.textContent=k+': '+money(amount)+(detailResult.total>0?' ('+num(amount/detailResult.total*100,1)+'%)':'');
      list.appendChild(li);
    });
  }

  function update() {
    const input={defects:$('defects').value,units:$('units').value,opportunities:$('opportunities').value,cost:$('cost').value,extra:$('extra').value,
      safety:$('safety').checked,lineDown:$('lineDown').checked,repeat:$('repeat').checked};
    const multiple=parseNumber(input.opportunities)>1;
    set('defects-label',multiple?'Total defects found':'Defective units');
    set('defects-hint',multiple?'Count each defect separately if a unit has more than one.':'Count each nonconforming unit once.');
    set('cost-label',multiple?'Cost per defect (USD)':'Cost per defective unit (USD)');
    const r=calculate(input);
    set('calc-error',r.ok?'':r.error);
    $('copy-summary').disabled=!r.ok;
    $('print-summary').disabled=!r.ok;
    $('out-sla').replaceChildren();
    if(!r.ok){
      ['ppm','rate','sigma','copq','yield','dpmo'].forEach(function(k){set('out-'+k,'—');});
      ['ppm-note','sigma-note','copq-note','yield-note','reasons','warning'].forEach(function(k){set('out-'+k,'');});
      $('urgency').className='urgency';
      set('out-action','Check inputs');
      set('out-action-text','Enter valid values to see a suggested response.');
      summary=''; set('print-content','');
      return;
    }
    set('out-ppm',num(r.ppm,r.ppm>=100?1:3));
    set('out-ppm-note',r.tier);
    set('out-rate',pct(r.defectRate));
    set('out-sigma',r.sigma===null?'N/A':r.sigma.toFixed(2));
    set('out-sigma-note',r.sigma===null?r.sigmaNote:'Long-term Z '+r.longTermZ.toFixed(2)+' + 1.5σ');
    set('out-copq',money(r.copq));
    set('out-copq-note',r.extra>0?money(r.directCost)+' defect costs + '+money(r.extra)+' additional':'Estimated cost for this delivery');
    set('out-yield',r.yieldPct===null?'N/A':num(r.yieldPct,4)+'%');
    set('out-yield-note',r.yieldPct===null?'Only when opportunities = 1':'');
    set('out-dpmo',num(r.dpmo,r.dpmo>=100?1:3));
    $('urgency').className='urgency '+r.action.id;
    set('out-action',r.action.title);
    set('out-action-text',r.action.text);
    set('out-reasons',r.action.reasons.join(' '));
    set('out-warning',r.ppm>2500?'Over 2,500 PPM: review the lot for a hold or sort before releasing it to production.':'');
    r.action.sla.forEach(function(s){
      const div=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=s[0];dd.textContent=s[1];div.append(dt,dd);$('out-sla').appendChild(div);
    });
    const lines=[
      'SQE Tools — Supplier Quality Summary',
      (r.opportunities===1?'Defective units: ':'Defects: ')+num(r.defects)+' / '+num(r.units)+' units received',
      'Opportunities per unit: '+num(r.opportunities),
      'PPM: '+num(r.ppm,3),
      'Defect rate: '+pct(r.defectRate),
      'Yield: '+(r.yieldPct===null?'N/A':num(r.yieldPct,4)+'%'),
      'DPMO: '+num(r.dpmo,3),
      'Approximate sigma level (1.5σ shift): '+(r.sigma===null?r.sigmaNote:r.sigma.toFixed(2)),
      'Estimated COPQ: '+money(r.copq),
      'Suggested action: '+r.action.title
    ];
    r.action.sla.forEach(function(s){lines.push(s[0]+': '+s[1]);});
    if(r.ppm>2500)lines.push('Over 2,500 PPM: review the lot for a hold or sort before release.');
    lines.push('https://sqe-tools.github.io/');
    summary=lines.join('\n');
    set('print-content',summary);
  }

  form.addEventListener('input',function(){set('copy-status','');update();});
  form.addEventListener('change',update);
  form.addEventListener('submit',function(e){e.preventDefault();update();});
  form.addEventListener('reset',function(){setTimeout(function(){set('copy-status','');update();},0);});
  $('detail-form').addEventListener('input',updateDetail);
  $('detail-form').addEventListener('submit',function(e){e.preventDefault();updateDetail();});
  $('load-detail').addEventListener('click',function(){
    Object.keys(detailDefaults).forEach(function(k){$('d-'+k).value=detailDefaults[k];});
    updateDetail();
  });
  $('use-detail').addEventListener('click',function(){
    updateDetail();
    if(!detailResult.ok)return;
    $('cost').value='0';
    $('extra').value=detailResult.total.toFixed(2);
    update();
    $('calculator').scrollIntoView({block:'start'});
    $('extra').focus({preventScroll:true});
  });
  $('copy-summary').addEventListener('click',async function(){
    if(!summary)return;
    try{
      if(navigator.clipboard && window.isSecureContext){
        await navigator.clipboard.writeText(summary);
      }else{
        const area=document.createElement('textarea');
        area.value=summary;area.className='copy-area';
        document.body.appendChild(area);area.select();
        const ok=document.execCommand('copy');area.remove();$('copy-summary').focus();
        if(!ok)throw new Error('Copy failed');
      }
      set('copy-status','Summary copied.');
    }catch(e){set('copy-status','Copying is unavailable. Use Print to save the summary.');}
    clearTimeout(timer);
    timer=setTimeout(function(){set('copy-status','');},4000);
  });
  $('print-summary').addEventListener('click',function(){if(summary)window.print();});
  update();updateDetail();
})();

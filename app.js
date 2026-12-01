const products = [
  {name:"Ψωμί",price:3,emoji:"🍞"},
  {name:"Γάλα",price:1,emoji:"🥛"},
  {name:"Χυμός",price:6,emoji:"🧃"},
  {name:"Μακαρόνια",price:2,emoji:"🍝"},
  {name:"Τυρί",price:8,emoji:"🧀"},
  {name:"Δημητριακά",price:4,emoji:"🥣"},
  {name:"Μπισκότα",price:9,emoji:"🍪"},
  {name:"Καφές",price:5,emoji:"☕"},
  {name:"Μέλι",price:10,emoji:"🍯"},
  {name:"Ελαιόλαδο",price:7,emoji:"🫒"}
];
const denominations = [1,2,5,10,20,50];
let basket = {};
let selectedOperation = null;
let changeOperation = null;
let paymentCounts = {};
let changeCounts = {};
let total = 0;
let paid = 0;
let change = 0;

const $ = id => document.getElementById(id);
const euro = n => `${n} €`;
function basketTotal(){return products.reduce((sum,p)=>sum+(basket[p.name]||0)*p.price,0)}
function renderProducts(){
  $("products").innerHTML = products.map(p=>`
    <article class="product">
      <div class="product-emoji">${p.emoji}</div>
      <div class="product-info"><div class="product-name">${p.name}</div><div class="price">${euro(p.price)}</div></div>
      <button class="add-btn" data-add="${p.name}">＋ Προσθήκη</button>
    </article>`).join("");
  document.querySelectorAll("[data-add]").forEach(btn=>btn.addEventListener("click",()=>addProduct(btn.dataset.add)));
}
function addProduct(name){basket[name]=(basket[name]||0)+1;renderBasket()}
function renderBasket(){
  const chosen=products.filter(p=>basket[p.name]);
  $("itemCount").textContent=`${Object.values(basket).reduce((a,b)=>a+b,0)} τεμάχια`;
  $("basketItems").innerHTML=chosen.length?chosen.map(p=>`
    <div class="basket-line"><span>${p.name} · ${basket[p.name]} ${basket[p.name]===1?"τεμάχιο":"τεμάχια"}</span><strong>${euro(p.price*basket[p.name])}</strong></div>`).join(""):'<p class="muted">Δεν έχεις προσθέσει προϊόντα.</p>';
  $("toCalculation").disabled=!chosen.length;
}
function renderCalculationBasket(){
  $("calculationBasket").innerHTML=products.filter(p=>basket[p.name]).map(p=>`
    <div class="basket-line"><span>${p.name} · ${basket[p.name]} ${basket[p.name]===1?"τεμάχιο":"τεμάχια"}</span><strong>${euro(p.price*basket[p.name])}</strong></div>`).join("");
}
function showStage(name){
  ["shopStage","calculationStage","paymentStage","changeStage","successStage"].forEach(id=>$(id).classList.add("hidden"));
  $(name).classList.remove("hidden");
  const number={shopStage:1,calculationStage:2,paymentStage:3,changeStage:4,successStage:4}[name];
  document.querySelectorAll(".step").forEach(s=>s.classList.toggle("active",Number(s.dataset.step)<=number));
  window.scrollTo({top:0,behavior:"smooth"});
}
function chooseOperation(buttons,op){buttons.forEach(b=>b.classList.toggle("selected",b.dataset.operation===op))}
function renderTotalEquation(){
  const itemPrices=products.flatMap(p=>Array(basket[p.name]||0).fill(p.price));
  const equation=$("totalEquation");
  equation.innerHTML=itemPrices.map((price,index)=>`${index?'<span class="equation-symbol" aria-hidden="true">+</span>':''}<span class="equation-box">${price} €</span>`).join("")+`<span class="equation-symbol" aria-hidden="true">=</span><input id="totalAnswer" class="equation-input" type="number" min="0" step="1" inputmode="numeric" aria-label="Αποτέλεσμα της πρόσθεσης" placeholder="?">`;
  equation.classList.remove("hidden");
}
function renderChangeEquation(){
  const equation=$("changeEquation");
  equation.innerHTML=`<span class="equation-box">${paid} €</span><span class="equation-symbol" aria-hidden="true">−</span><span class="equation-box">${total} €</span><span class="equation-symbol" aria-hidden="true">=</span><input id="changeAnswer" class="equation-input" type="number" min="0" step="1" inputmode="numeric" aria-label="Αποτέλεσμα της αφαίρεσης" placeholder="?">`;
  equation.classList.remove("hidden");
}
document.querySelectorAll(".operation[data-operation]").forEach(btn=>{
  if(btn.classList.contains("change-operation")) return;
  btn.addEventListener("click",()=>{
    selectedOperation=btn.dataset.operation;
    chooseOperation([...document.querySelectorAll("#calculationStage .operation")],selectedOperation);
    if(selectedOperation==="add") renderTotalEquation();
    else {$("totalEquation").innerHTML="";$("totalEquation").classList.add("hidden")}
    feedback("totalFeedback",selectedOperation==="add"?"Σωστά! Για να βρεις το συνολικό κόστος, προσθέτεις τις τιμές.":"Όχι αυτή τη φορά. Για να βρεις το συνολικό κόστος, πρόσθεσε τις τιμές.",selectedOperation==="add");
  });
});
document.querySelectorAll(".change-operation").forEach(btn=>btn.addEventListener("click",()=>{
  changeOperation=btn.dataset.operation;
  chooseOperation([...document.querySelectorAll(".change-operation")],changeOperation);
  if(changeOperation==="subtract") renderChangeEquation();
  else {$("changeEquation").innerHTML="";$("changeEquation").classList.add("hidden")}
  feedback("changeFeedback",changeOperation==="subtract"?"Σωστά! Για να βρεις τα ρέστα, αφαιρείς το κόστος από το ποσό που πλήρωσες.":"Όχι αυτή τη φορά. Για να βρεις τα ρέστα, αφαίρεσε το κόστος από το ποσό που πλήρωσες.",changeOperation==="subtract");
}));
$("toCalculation").addEventListener("click",()=>{
  total=basketTotal();selectedOperation=null;$("totalEquation").innerHTML="";$("totalEquation").classList.add("hidden");$("totalFeedback").textContent="";
  chooseOperation([...document.querySelectorAll("#calculationStage .operation")],null);
  renderCalculationBasket();showStage("calculationStage");
});
$("checkTotal").addEventListener("click",()=>{
  if(!selectedOperation){feedback("totalFeedback","Πρώτα διάλεξε ποια πράξη χρειάζεται.",false);return}
  if(selectedOperation!=="add"){feedback("totalFeedback","Σκέψου ξανά: θέλουμε να βρούμε πόσο κοστίζουν όλα μαζί.",false);return}
  const answer=Number($("totalAnswer").value);
  if($("totalAnswer").value===""||!Number.isInteger(answer)){feedback("totalFeedback","Γράψε ένα ολόκληρο ποσό σε ευρώ.",false);return}
  if(answer!==total){feedback("totalFeedback","Δεν είναι σωστό ακόμη. Πρόσθεσε τις τιμές από το καλάθι και ξαναδοκίμασε.",false);return}
  feedback("totalFeedback","Σωστά! Υπολόγισες το συνολικό κόστος.",true);
  setTimeout(()=>{paymentCounts={};renderMoney("paymentMoney",paymentCounts,"paidAmount");$("receiptTotal").textContent=euro(total);$("paymentFeedback").textContent="";showStage("paymentStage")},700);
});
function feedback(id,msg,good){$(id).textContent=msg;$(id).className="feedback "+(good?"good":"bad")}
function sumCounts(counts){return denominations.reduce((s,d)=>s+d*(counts[d]||0),0)}
function moneyImage(value){
  if(value<=2){
    const outer=value===1?"#c6c9c8":"#d2a63b";
    const inner=value===1?"#d8aa3c":"#c7cbca";
    const edge=value===1?"#8d9291":"#987526";
    return `<svg class="money-image coin-image" viewBox="0 0 100 100" role="img" aria-label="Κέρμα ${value} ευρώ"><defs><linearGradient id="coin-${value}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff4bd"/><stop offset=".45" stop-color="${inner}"/><stop offset="1" stop-color="${edge}"/></linearGradient></defs><circle cx="50" cy="50" r="47" fill="${outer}" stroke="#7c8180" stroke-width="2"/><circle cx="50" cy="50" r="41" fill="none" stroke="#f7f4e6" stroke-width="1.5"/><circle cx="50" cy="50" r="33" fill="url(#coin-${value})" stroke="${edge}" stroke-width="2"/><circle cx="50" cy="50" r="27" fill="none" stroke="#f7e4a1" stroke-width="1"/><path d="M50 18v7M50 75v7M18 50h7M75 50h7M27 27l5 5M68 68l5 5M73 27l-5 5M32 68l-5 5" stroke="#fff3c0" stroke-width="2"/><text x="50" y="58" text-anchor="middle" font-family="serif" font-size="23" font-weight="700" fill="#55431d">${value}€</text><text x="50" y="68" text-anchor="middle" font-size="5" letter-spacing="1.2" fill="#55431d">EURO</text></svg>`;
  }
  const palettes={5:["#1267a5","#4aa6d8","#b9e2f5"],10:["#d9671e","#f69a3c","#ffd19a"],20:["#387f9c","#a7d5df","#d9eef0"],50:["#98613c","#dfb477","#f0d7a9"]};
  const [dark,light,pale]=palettes[value]||palettes[5];
  return `<svg class="money-image note-image" viewBox="0 0 180 100" role="img" aria-label="Χαρτονόμισμα ${value} ευρώ"><defs><linearGradient id="note-${value}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${pale}"/><stop offset=".48" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient><pattern id="lines-${value}" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><path d="M0 0v5" stroke="${dark}" stroke-opacity=".16" stroke-width="1"/></pattern></defs><rect x="2" y="3" width="176" height="94" rx="9" fill="url(#note-${value})" stroke="${dark}" stroke-width="3"/><rect x="7" y="8" width="166" height="84" rx="6" fill="url(#lines-${value})" stroke="#fff7dc" stroke-opacity=".8" stroke-width="1.5"/><path d="M13 21h154M13 79h154" stroke="#fff" stroke-opacity=".55"/><path d="M59 70V39l18-15 18 15v31h-9V43l-9-8-9 8v27z" fill="${dark}" opacity=".66"/><path d="M66 70V44l11-10 11 10v26M72 70V48h10v22" fill="none" stroke="#fff7e5" stroke-width="2" opacity=".8"/><path d="M119 20v60" stroke="#fff" stroke-width="8" opacity=".22"/><path d="M119 20v60" stroke="${dark}" stroke-width="1" stroke-dasharray="2 2" opacity=".55"/><g fill="#fff9df" opacity=".9"><path d="m37 25 2 5 5 .2-4 3 1.5 5-4.5-2.8-4.5 2.8 1.5-5-4-3 5-.2z"/><path d="m143 62 2 5 5 .2-4 3 1.5 5-4.5-2.8-4.5 2.8 1.5-5-4-3 5-.2z"/><circle cx="150" cy="32" r="2"/><circle cx="29" cy="66" r="2"/></g><text x="15" y="37" font-family="serif" font-size="23" font-weight="700" fill="#fff">${value}</text><text x="17" y="50" font-size="7" font-weight="800" letter-spacing="1" fill="${dark}">EURO</text><text x="164" y="76" text-anchor="end" font-family="serif" font-size="19" font-weight="700" fill="#fff">€</text><text x="90" y="88" text-anchor="middle" font-size="5" font-weight="700" letter-spacing="2" fill="${dark}">ΕΥΡΩ • EURO • ΕΥΡΩ</text></svg>`;
}
function renderMoney(containerId,counts,totalId){
  $(containerId).innerHTML=denominations.map(d=>`
    <button class="money-btn" data-money="${d}" aria-label="Προσθήκη ${d} ευρώ">${moneyImage(d)}<span class="money-symbol">${d} €</span><small>Προσθήκη</small></button>`).join("");
  $(containerId).querySelectorAll("[data-money]").forEach(btn=>btn.addEventListener("click",()=>{
    const d=Number(btn.dataset.money);counts[d]=(counts[d]||0)+1;updateMoneyTotal(counts,totalId);
    btn.querySelector("small").textContent=`Επιλέχθηκαν: ${counts[d]}`;
  }));
  updateMoneyTotal(counts,totalId);
}
function updateMoneyTotal(counts,totalId){$(totalId).textContent=euro(sumCounts(counts))}
$("clearPayment").addEventListener("click",()=>{paymentCounts={};renderMoney("paymentMoney",paymentCounts,"paidAmount")});
$("checkPayment").addEventListener("click",()=>{
  paid=sumCounts(paymentCounts);
  if(paid<total){feedback("paymentFeedback","Το ποσό δεν φτάνει για να πληρώσεις. Πρόσθεσε κι άλλα χρήματα.",false);return}
  if(paid===0){feedback("paymentFeedback","Διάλεξε πρώτα τα χρήματα με τα οποία θα πληρώσεις.",false);return}
  change=paid-total;
  $("changePaid").textContent=euro(paid);$("changeCost").textContent=euro(total);
  $("changeEquation").innerHTML="";$("changeEquation").classList.add("hidden");changeOperation=null;
  chooseOperation([...document.querySelectorAll(".change-operation")],null);
  $("changeFeedback").textContent="";$("makeChangePanel").classList.add("hidden");
  showStage("changeStage");
});
$("checkChange").addEventListener("click",()=>{
  if(!changeOperation){feedback("changeFeedback","Πρώτα διάλεξε ποια πράξη χρειάζεται.",false);return}
  if(changeOperation!=="subtract"){feedback("changeFeedback","Σκέψου ξανά: για τα ρέστα βρίσκουμε τη διαφορά.",false);return}
  const answer=Number($("changeAnswer").value);
  if($("changeAnswer").value===""||!Number.isInteger(answer)){feedback("changeFeedback","Γράψε ένα ολόκληρο ποσό σε ευρώ.",false);return}
  if(answer!==change){feedback("changeFeedback","Δεν είναι σωστό ακόμη. Αφαίρεσε το κόστος από τα χρήματα που έδωσες.",false);return}
  feedback("changeFeedback","Σωστά! Τώρα σχημάτισε τα ρέστα με χρήματα.",true);
  $("makeChangePanel").classList.remove("hidden");changeCounts={};renderMoney("changeMoney",changeCounts,"madeAmount");
  $("madeFeedback").textContent="";
  $("makeChangePanel").scrollIntoView({behavior:"smooth",block:"start"});
});
$("clearChange").addEventListener("click",()=>{changeCounts={};renderMoney("changeMoney",changeCounts,"madeAmount")});
$("checkMadeChange").addEventListener("click",()=>{
  const made=sumCounts(changeCounts);
  if(made===change){feedback("madeFeedback","Μπράβο! Σχημάτισες ακριβώς τα ρέστα.",true);setTimeout(()=>showStage("successStage"),900)}
  else if(made<change) feedback("madeFeedback","Δεν έχεις φτάσει ακόμη το ποσό των ρέστων. Πρόσθεσε χρήματα.",false);
  else feedback("madeFeedback","Έχεις βάλει περισσότερα χρήματα από τα ρέστα. Καθάρισε και ξαναδοκίμασε.",false);
});
function restart(){
  basket={};selectedOperation=null;changeOperation=null;paymentCounts={};changeCounts={};total=0;paid=0;change=0;
  $("totalEquation").innerHTML="";$("totalEquation").classList.add("hidden");
  $("changeEquation").innerHTML="";$("changeEquation").classList.add("hidden");
  ["totalFeedback","paymentFeedback","changeFeedback","madeFeedback"].forEach(id=>$(id).textContent="");
  $("makeChangePanel").classList.add("hidden");renderBasket();showStage("shopStage");
}
$("restart").addEventListener("click",restart);
$("newPurchase").addEventListener("click",restart);
renderProducts();renderBasket();

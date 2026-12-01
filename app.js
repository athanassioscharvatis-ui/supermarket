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
document.querySelectorAll(".operation[data-operation]").forEach(btn=>{
  if(btn.classList.contains("change-operation")) return;
  btn.addEventListener("click",()=>{selectedOperation=btn.dataset.operation;chooseOperation([...document.querySelectorAll("#calculationStage .operation")],selectedOperation);$("totalFeedback").textContent=""});
});
document.querySelectorAll(".change-operation").forEach(btn=>btn.addEventListener("click",()=>{
  changeOperation=btn.dataset.operation;chooseOperation([...document.querySelectorAll(".change-operation")],changeOperation);$("changeFeedback").textContent="";
}));
$("toCalculation").addEventListener("click",()=>{
  total=basketTotal();selectedOperation=null;$("totalAnswer").value="";$("totalFeedback").textContent="";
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
function renderMoney(containerId,counts,totalId){
  $(containerId).innerHTML=denominations.map(d=>`
    <button class="money-btn" data-money="${d}"><span class="money-symbol">${d} €</span><small>Προσθήκη</small></button>`).join("");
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
  $("changeAnswer").value="";changeOperation=null;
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
  $("totalAnswer").value="";$("changeAnswer").value="";
  ["totalFeedback","paymentFeedback","changeFeedback","madeFeedback"].forEach(id=>$(id).textContent="");
  $("makeChangePanel").classList.add("hidden");renderBasket();showStage("shopStage");
}
$("restart").addEventListener("click",restart);
$("newPurchase").addEventListener("click",restart);
renderProducts();renderBasket();

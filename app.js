const BONUS_SPLIT = {

    "Emergency Fund": 40,

    "Vacation Fund": 20,

    "Investment Fund": 20,

    "Bonus Reserve": 20
};

let additionalIncomeThisMonth = 0;
let selectedDate = new Date();
let expenseSortColumn = "transaction_date";
let expenseSortAscending = false;
console.log("selectedDate:", selectedDate);
console.log("Month:", selectedDate.getMonth() + 1);
console.log("Label:", selectedDate.toLocaleDateString(
    "en-US",
    {
        month: "long",
        year: "numeric"
    }
));

async function loadCategories() {

    const { data } =
        await supabaseClient
        .from("categories")
        .select("*")
        .order("sort_order");

    const category =
        document.getElementById("category");

    category.innerHTML = "";

    data.forEach(c => {

        category.innerHTML += `
            <option value="${c.id}">
                ${c.name}
            </option>
        `;

    });

    loadSubcategories();
}
async function loadSubcategories() {

    const categoryId =
        document.getElementById("category").value;

    const { data } =
        await supabaseClient
        .from("subcategories")
        .select("*")
        .eq("category_id", categoryId);

    const sub =
        document.getElementById("subcategory");

    sub.innerHTML = "";

    data.forEach(s => {

        sub.innerHTML += `
            <option value="${s.id}">
                ${s.name}
            </option>
        `;

    });
}

document
.getElementById("category")
.addEventListener(
    "change",
    loadSubcategories
);
function getCurrentMonthStart() {

    const today =
        new Date();

    return `${today.getFullYear()}-${
        String(
            today.getMonth() + 1
        ).padStart(2, "0")
    }-01`;
}

function getSelectedMonthStart() {

    return `${selectedDate.getFullYear()}-${
        String(
            selectedDate.getMonth() + 1
        ).padStart(2, "0")
    }-01`;

}

function getSelectedMonthEnd() {

    const lastDay =
        new Date(
            selectedDate.getFullYear(),
            selectedDate.getMonth() + 1,
            0
        ).getDate();

    return `${selectedDate.getFullYear()}-${
        String(
            selectedDate.getMonth() + 1
        ).padStart(2, "0")
    }-${
        String(lastDay).padStart(2, "0")
    }`;

}

function updateMonthLabel() {

    const label =
        document.getElementById(
            "selectedMonthLabel"
        );

    if(!label)
        return;

    label.textContent =
        selectedDate.toLocaleDateString(
            "en-US",
            {
                month:"long",
                year:"numeric"
            }
        );

    const todayBtn =
        document.getElementById(
            "todayBtn"
        );

    if(todayBtn){

        const today =
            new Date();

        const isCurrentMonth =

            today.getFullYear() ===
            selectedDate.getFullYear()

            &&

            today.getMonth() ===
            selectedDate.getMonth();

        todayBtn.disabled =
            isCurrentMonth;

    }

}
function refreshSelectedMonth(){
    loadDashboard();
    loadExpenses();
    loadIncomeHistory();
    loadTransferHistory();
    loadTopCategories();
    loadIncomeBreakdown();
    loadSummary();
    loadBudgetProgress();
    loadWeeklyGroceries();
}

function changeMonth(offset) {

    console.log(
        "changeMonth called:",
        offset
    );
    
    selectedDate.setMonth(
        selectedDate.getMonth() + offset
    );

    updateMonthLabel();
    refreshSelectedMonth();

}

function goToCurrentMonth(){

    selectedDate = new Date();

    updateMonthLabel();
    refreshSelectedMonth();

}


function getCurrentMonthEnd() {

    const today =
        new Date();

    const lastDay =
        new Date(
            today.getFullYear(),
            today.getMonth() + 1,
            0
        ).getDate();

    return `${today.getFullYear()}-${
        String(
            today.getMonth() + 1
        ).padStart(2, "0")
    }-${
        String(lastDay)
        .padStart(2, "0")
    }`;
}
function formatMKD(value) {

    return Number(value)
        .toLocaleString('mk-MK', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });

}
async function loadExpenseAccounts() {

    const { data } =
        await supabaseClient
            .from("accounts")
            .select("*")
            .order("name");

    const select =
        document.getElementById("expenseAccount");

    select.innerHTML = "";

    data.forEach(a => {

        select.innerHTML += `
            <option value="${a.id}">
                ${a.name}
            </option>
        `;
    });
    const visaDebit =
    data.find(a => a.name === "Visa Debit");

    if(visaDebit){
        select.value = visaDebit.id;
    }
}


async function loadIncomeAccounts() {

    const { data } =
        await supabaseClient
            .from("accounts")
            .select("*")
            .order("name");

    const select =
        document.getElementById("incomeAccount");

    select.innerHTML = "";

    data.forEach(a => {

        select.innerHTML += `
            <option value="${a.id}">
                ${a.name}
            </option>
        `;
    });
    const visaDebit =
    data.find(a => a.name === "Visa Debit");

    if(visaDebit){
        select.value = visaDebit.id;
    }
}

async function loadAdditionalIncome() {

    const today = new Date();

    const firstDay =
    getCurrentMonthStart();

    const { data, error } =
        await supabaseClient
            .from("incomes")
            .select(`
                amount,
                income_sources(name)
            `)
            .gte(
                "income_date",
                firstDay
            );

    if(error){
        console.error(error);
        return;
    }

    additionalIncomeThisMonth = 0;

    data.forEach(i => {

        const source =
            i.income_sources?.name || "";

        if(
            source.toLowerCase() !== "salary"
        ){
            additionalIncomeThisMonth += Number(i.amount);
        }

    });



    document
        .getElementById(
            "additionalIncomeInfo"
        )
        .innerHTML =
        `
        <strong>
            Additional Income This Month:
        </strong>
        <br>
        ${formatMKD(additionalIncomeThisMonth)}
        MKD
        `;

    if(additionalIncomeThisMonth > 0){
    calculateBonusPlan();
}
}


async function calculateBonusPlan() {

    const customBonus =
        Number(
            document.getElementById(
                "customBonusAmount"
            ).value
        );

    const bonus =
        customBonus > 0
        ? customBonus
        : additionalIncomeThisMonth;

    if (bonus <= 0) {
        document
            .getElementById("bonusPlanner")
            .innerHTML =
            "No additional income available.";

        return;
    }

    const { data, error } =
        await supabaseClient
            .from("savings_goals")
            .select(`
                *,
                accounts!savings_goals_account_id_fkey(
                    balance
                )
            `);

    if (error) {
        console.error(error);
        return;
    }

    let html = `
        <table>
            <tr>
                <th>Goal</th>
                <th>Transfer</th>
            </tr>
    `;

    let activePercent = 0;

    const goals = [];

    data.forEach(g => {

        const current =
            Number(
                g.accounts?.balance || 0
            );

        const target =
            Number(
                g.target_amount
            );

        const remaining =
            Math.max(
                target - current,
                0
            );

        if (remaining > 0) {

            const percent =
                BONUS_SPLIT[g.name] || 0;

            activePercent += percent;

            goals.push({
                name: g.name,
                current,
                target,
                remaining,
                percent
            });

console.log(
    g.name,
    "remaining:",
    remaining,
    "percent:",
    BONUS_SPLIT[g.name]
);            
        }

    });
console.log("Savings Goals Data:", data);
console.log("Goals Array:", goals);
console.log("activePercent:", activePercent);
    let plannedTotal = 0;

    goals.forEach(g => {

        const amount =
            bonus *
            (
                g.percent /
                activePercent
            );

        plannedTotal += amount;

        html += `
            <tr>
                <td>
                    ${g.name}
                    <br>
                    <small>
                        Remaining:
                        ${formatMKD(g.remaining)}
                        MKD
                    </small>
                </td>

                <td>
                    ${formatMKD(amount)}
                    MKD
                </td>
            </tr>
        `;
    });

    html += `
        <tr style="font-weight:bold">
            <td>Total Bonus</td>
            <td>
                ${formatMKD(plannedTotal)}
                MKD
            </td>
        </tr>
    `;

    html += "</table>";

    document
        .getElementById("bonusPlanner")
        .innerHTML = html;
}


async function loadRecurringSummary() {

    const { data, error } =
        await supabaseClient
            .from("recurring_expenses")
            .select("*")
            .eq("active", true);

    if(error){
        console.error(error);
        return;
    }

    const now = new Date();

const firstDay =
    getCurrentMonthStart();

const { data: paidTransactions } =
    await supabaseClient
        .from("transactions")
        .select(`
            amount,
            note
        `)
        .gte(
            "transaction_date",
            firstDay
        );

    const currentMonth =
        new Date().getMonth() + 1;

    const totals = {};

    let grandTotal = 0;
let paidTotal = 0;
    data.forEach(r => {

        if(r.seasonal){

            const active =

                r.start_month <= r.end_month

                ? (
                    currentMonth >= r.start_month &&
                    currentMonth <= r.end_month
                )

                : (
                    currentMonth >= r.start_month ||
                    currentMonth <= r.end_month
                );

            if(!active){
                return;
            }
        }
const paidTransaction =
    paidTransactions.find(t =>
        (t.note || "") ===
        `Recurring: ${r.name}`
    );

const alreadyPaid =
    !!paidTransaction;

if(alreadyPaid){

    paidTotal +=
        Number(
            paidTransaction.amount
        );
}
        const category =
            r.category || "Other";

        totals[category] =
            (totals[category] || 0)
            +
            Number(r.amount);

        grandTotal +=
            Number(r.amount);
    });
const remainingTotal =
    grandTotal - paidTotal;


    
    let html = "";

    Object.entries(totals)
        .forEach(([cat,total]) => {

            html += `
                <div
                    style="
                        display:flex;
                        justify-content:space-between;
                        margin-bottom:4px;
                    ">
                    <span>${cat}</span>
                    <strong>
                        ${formatMKD(total)}
                    </strong>
                </div>
            `;
        });

    html += `
    <hr>

    <div
        style="
            display:flex;
            justify-content:space-between;
        ">
        <span>Total Planned</span>
        <strong>
            ${formatMKD(grandTotal)}
        </strong>
    </div>

    <div
        style="
            display:flex;
            justify-content:space-between;
            color:green;
        ">
        <span>Already Paid</span>
        <strong>
            ${formatMKD(paidTotal)}
        </strong>
    </div>

    <div
        style="
            display:flex;
            justify-content:space-between;
            color:red;
            font-size:18px;
            font-weight:bold;
        ">
        <span>Remaining</span>
        <span>
            ${formatMKD(remainingTotal)}
        </span>
    </div>
`;

    document
        .getElementById(
            "recurringSummary"
        )
        .innerHTML = html;
}
async function loadRecurringExpenses() {

    const { data, error } =
        await supabaseClient
            .from("recurring_expenses")
            .select(`*`)
            .eq("active", true)
            .order("category", { ascending: true })
            .order("sort_order", { ascending: true })
            .order("name", { ascending: true });

    if(error){
        console.error(error);
        return;
    }

   const now = new Date();

const today =
    now.getDate();

    const currentMonth =
    now.getMonth() + 1;

const firstDay =
    getCurrentMonthStart();

    const { data: paidTransactions } =
    await supabaseClient
        .from("transactions")
        .select("note")
        .gte(
            "transaction_date",
            firstDay
        );


    const { data: accounts } =
    await supabaseClient
        .from("accounts")
        .select("id,name")
        .order("id");
    
    
    let html = `
        <table>
            <tr>
                <th>Name</th>
                <th>Due</th>
                <th>Amount</th>
                <th>Account</th>
                <th>Action</th>
            </tr>
    `;

    
    let currentCategory = "";
    
    
    
    data.forEach(r => {

    if(r.seasonal){

        const active =

            r.start_month <= r.end_month

            ? (
                currentMonth >= r.start_month &&
                currentMonth <= r.end_month
            )

            : (
                currentMonth >= r.start_month ||
                currentMonth <= r.end_month
            );

        if(!active){
            return;
        }
    }

const category =
    r.category || "Other";

if(category !== currentCategory){

    currentCategory =
        category;

    html += `
        <tr>
            <td colspan="5"
                style="
                    font-weight:bold;
                    background:#f0f0f0;
                ">
                ${currentCategory}
            </td>
        </tr>
    `;
}
        const alreadyPaid =
    paidTransactions.some(t =>
        (t.note || "") ===
        `Recurring: ${r.name}`
    );
        let dueClass =
            "recurring-good";

        const daysLeft =
            r.due_day - today;

        if(daysLeft < 0){
            dueClass =
                "recurring-danger";
        }
        else if(daysLeft <= 3){
            dueClass =
                "recurring-warning";
        }

        html += `
            <tr>
                <td>${r.name}</td>

                <td class="${dueClass}">
                    ${r.due_day}
                </td>

                <td>
    <input
        type="number"
        id="recurringAmount${r.id}"
        value="${r.amount}"
        style="width:90px">
</td>

<td>

    <select
        id="recurringAccount${r.id}">

        ${
            accounts
            .map(a => `
                <option
                    value="${a.id}"
                    ${
                        a.id === r.account_id
                        ? "selected"
                        : ""
                    }>
                    ${a.name}
                </option>
            `)
            .join("")
        }

    </select>

</td>

<td>
                    ${
    alreadyPaid

    ? `<span style="color:green">
         ✓ Paid
       </span>`

    : `
      <button
          class="pay-btn"
          onclick="payRecurring(${r.id})">
          Pay
      </button>
      `
}
                </td>
            </tr>
        `;
    });

    html += "</table>";

    document
        .getElementById("recurringExpenses")
        .innerHTML = html;
}

// Split a credit payment: up to the scheduled instalment reduces debt;
// anything above it is held by the bank as a prepayment.
function getCreditPaymentSplit(amount, monthlyPayment) {
    const paid = Math.max(0, Number(amount) || 0);
    const instalment = Math.max(0, Number(monthlyPayment) || 0);
    const principalReduction = Math.min(paid, instalment);
    const prepaymentAdded = Math.max(0, paid - instalment);
    return { principalReduction, prepaymentAdded };
}

async function payRecurring(id) {
    const amount = Number(document.getElementById(`recurringAmount${id}`).value);
    if(!Number.isFinite(amount) || amount <= 0){
        alert("Invalid amount");
        return;
    }

    const { data: recurring, error } = await supabaseClient
        .from("recurring_expenses").select("*").eq("id", id).single();
    if(error || !recurring){
        console.error(error);
        alert("Could not load this recurring expense.");
        return;
    }

    const selectedAccountId = Number(document.getElementById(`recurringAccount${id}`).value);
    const creditMatch = (recurring.name || "").trim().match(/^Credit\s*\d+$/i);
    let linkedCredit = null;
    let creditSplit = { principalReduction: 0, prepaymentAdded: 0 };

    if(creditMatch){
        const { data: credit, error: creditError } = await supabaseClient
            .from("credits").select("id,name,current_balance,monthly_payment,prepayment_balance")
            .ilike("name", recurring.name.trim()).maybeSingle();

        if(creditError || !credit){
            console.error("Credit lookup failed:", creditError);
            alert(`Could not find ${recurring.name} in the credits table. No payment was recorded.`);
            return;
        }

        linkedCredit = credit;
        creditSplit = getCreditPaymentSplit(amount, credit.monthly_payment);

        if(creditSplit.principalReduction > Number(credit.current_balance)){
            alert("The regular part of this payment exceeds the remaining credit balance.");
            return;
        }
    }

    const today = getLocalDateString();
    const { error: transactionError } = await supabaseClient
        .from("transactions")
        .insert({
            transaction_date: today,
            amount,
            category_id: recurring.category_id,
            subcategory_id: recurring.subcategory_id,
            account_id: selectedAccountId,
            note: `Recurring: ${recurring.name}`,
            credit_principal_amount: linkedCredit ? creditSplit.principalReduction : null,
            credit_prepayment_amount: linkedCredit ? creditSplit.prepaymentAdded : null
        });

    if(transactionError){
        console.error(transactionError);
        alert("Could not record the payment.");
        return;
    }

    const { data: account, error: accountError } = await supabaseClient
        .from("accounts").select("balance").eq("id", selectedAccountId).single();

    if(accountError || !account){
        console.error(accountError);
        alert("Payment was recorded, but the account balance could not be loaded. Please check the account.");
        return;
    }

    const { error: accountUpdateError } = await supabaseClient
        .from("accounts")
        .update({ balance: Number(account.balance) - amount })
        .eq("id", selectedAccountId);

    if(accountUpdateError){
        console.error(accountUpdateError);
        alert("Payment was recorded, but the account balance could not be updated. Please check the account.");
        return;
    }

    if(linkedCredit){
        const newCurrentBalance = Math.max(0, Number(linkedCredit.current_balance) - creditSplit.principalReduction);
        const newPrepaymentBalance = Number(linkedCredit.prepayment_balance || 0) + creditSplit.prepaymentAdded;

        const { error: creditUpdateError } = await supabaseClient
            .from("credits")
            .update({
                current_balance: newCurrentBalance,
                prepayment_balance: newPrepaymentBalance
            })
            .eq("id", linkedCredit.id);

        if(creditUpdateError){
            console.error("Credit balance update failed:", creditUpdateError);
            alert("The expense and account were updated, but the credit balances could not be updated. Please check Supabase.");
            return;
        }
    }

    const { error: recurringUpdateError } = await supabaseClient
        .from("recurring_expenses").update({ amount }).eq("id", id);
    if(recurringUpdateError) console.error(recurringUpdateError);

    await Promise.all([
        loadDashboard(), loadExpenses(), loadSummary(), loadAccounts(),
        loadCredits(), loadNetWorth(), loadBudgetProgress(),
        loadWeeklyGroceries(), loadRecurringExpenses(), loadRecurringSummary(),
        refreshAccountViews()
    ]);

    alert(`${recurring.name} paid successfully`);
}

async function loadNetWorth() {

    const { data: accounts } =
        await supabaseClient
            .from("accounts")
            .select("balance");

    const { data: credits } =
        await supabaseClient
            .from("credits")
            .select("current_balance");

    let assets = 0;
    let debt = 0;

    accounts.forEach(a => {
        assets += Number(a.balance);
    });

    credits.forEach(c => {
        debt += Number(c.current_balance);
    });

    const netWorth =
        assets - debt;

    let netWorthColor =
        "#f44336";

    if(netWorth > 0){
        netWorthColor =
            "#4caf50";
    }

    document
        .getElementById("netWorth")
        .innerHTML =
        `
        <table>

            <tr>
                <td>Assets</td>
                <td>
                    ${formatMKD(assets)}
                    MKD
                </td>
            </tr>

            <tr>
                <td>Debt</td>
                <td>
                    ${formatMKD(debt)}
                    MKD
                </td>
            </tr>

            <tr style="
                font-weight:bold;
                color:${netWorthColor};
            ">
                <td>Net Worth</td>
                <td>
                    ${formatMKD(netWorth)}
                    MKD
                </td>
            </tr>

        </table>
        `;
}



async function loadSavingsGoals() {

    const { data, error } =
    await supabaseClient
        .from("savings_goals")
        .select(`
            *,
            accounts!savings_goals_account_id_fkey(
                balance
            )
        `);

    if(error){
        console.error(error);
        return;
    }

    let html = "";

    data.forEach(g => {

        const current =
            Number(
                 g.accounts?.balance || 0
            );

        const target =
            Number(
                g.target_amount
            );

        const percent =
            target > 0
            ? (current / target) * 100
            : 0;

        let color = "#4caf50";

        if(percent >= 80){
            color = "#2196f3";
        }

        if(percent >= 100){
            color = "#9c27b0";
        }

        html += `

            <div class="goal-card">

                <div class="goal-title">
                    ${g.name}
                </div>

                <div>

                    ${formatMKD(current)}

                    /

                    ${formatMKD(target)}

                    MKD

                </div>

                <div>

                    ${percent
                        .toFixed(1)
                        .replace(".", ",")}%

                </div>

                <div class="goal-bar-container">

                    <div
                        class="goal-bar"
                        style="
                            width:${Math.min(percent,100)}%;
                            background:${color};
                        ">
                    </div>

                </div>

            </div>

        `;
    });

    document
        .getElementById("savingsGoals")
        .innerHTML = html;
}


async function saveExpense() {
const accountId =
    Number(
        document.getElementById("expenseAccount").value
    );

const { data: account } =
    await supabaseClient
        .from("accounts")
        .select("*")
        .eq("id", accountId)
        .single();

const amount =
    Number(
        document.getElementById("amount").value
    );

if(amount > account.balance){

    alert("Insufficient balance");

    return;
}
    

    
    await supabaseClient
        .from("transactions")
        .insert({

            transaction_date:
                document.getElementById("date").value,

            amount: amount,

            category_id:
                Number(
                  document.getElementById("category").value
                ),

            subcategory_id:
                Number(
                  document.getElementById("subcategory").value
                ),
account_id:
    Number(
        document.getElementById(
            "expenseAccount"
        ).value
    ),
            note:
                document.getElementById("note").value
        });


await supabaseClient
    .from("accounts")
    .update({
        balance:
            Number(account.balance)
            - amount
    })
    .eq("id", accountId);

alert("Saved");

loadExpenseAccounts();

document.getElementById("amount").value = "";
document.getElementById("note").value = "";
    
    
    loadAccounts();
    loadSavingsGoals();
    loadNetWorth();
    loadDashboard();
    loadSummary();
    loadExpenses();
    loadBudgetProgress();
    loadWeeklyGroceries();
    loadTopCategories();
    
    await refreshAccountViews();
}


async function loadSummary() {

const firstDay =
    getSelectedMonthStart();

const lastDay =
    getSelectedMonthEnd();

    const { data, error } =
        await supabaseClient
            .from("transactions")
            .select(`
                amount,
                category_id,
                categories(name)
            `)
            .gte(
            "transaction_date",
            firstDay
        )
        .lte(
            "transaction_date",
            lastDay
        );

    if (error) {
        console.error(error);
        return;
    }

    const totals = {};

    let grandTotal = 0;

    data.forEach(t => {

        const category =
            t.categories?.name || "Other";

        const amount =
            Number(t.amount);

        totals[category] =
            (totals[category] || 0)
            + amount;

        grandTotal += amount;
    });

    let html = `
        <table>
            <tr>
                <th>Category</th>
                <th>Total</th>
            </tr>
    `;

    Object.entries(totals)
    .sort((a,b)=>b[1]-a[1])
    .forEach(([name,total]) => {

        const percent =
            grandTotal > 0
            ? (total / grandTotal) * 100
            : 0;

        html += `
            <tr>
                <td>${name}</td>
                <td>
                    ${formatMKD(total)} MKD / 
                     
                    <small style="color:#666;">
                        ${percent.toFixed(1).replace(".", ",")}%
                    </small>
                </td>
            </tr>
        `;
    });

    html += `
    <tr style="font-weight:bold">
        <td>TOTAL</td>
        <td>${formatMKD(grandTotal)} MKD</td>
    </tr>
</table>
`;

    document
        .getElementById("summary")
        .innerHTML = html;
}

async function loadBudgetProgress() {

    const firstDay =
    getSelectedMonthStart();

const lastDay =
    getSelectedMonthEnd();

    const { data: incomes } =
        await supabaseClient
            .from("incomes")
            .select("amount")
            .gte(
            "income_date",
            firstDay
        )
        .lte(
            "income_date",
            lastDay
        );

    const { data: expenses } =
        await supabaseClient
            .from("transactions")
            .select("amount")
            .gte(
            "transaction_date",
            firstDay
        )
        .lte(
            "transaction_date",
            lastDay
        );

    let income = 0;
    let spent = 0;

    incomes.forEach(i => income += Number(i.amount));
    expenses.forEach(e => spent += Number(e.amount));

    const percent =
        income > 0
        ? (spent / income) * 100
        : 0;
const bar =
    document.getElementById("budgetBar");

if (percent < 50) {
    bar.style.background = "#4caf50";
}
else if (percent < 80) {
    bar.style.background = "#ff9800";
}
else {
    bar.style.background = "#f44336";
}
    
    document
        .getElementById("budgetBar")
        .style.width =
        Math.min(percent,100) + "%";

    document
    .getElementById("budgetText")
    .innerHTML =
    `${formatMKD(spent)} / ${formatMKD(income)} MKD (${percent.toFixed(1).replace('.', ',')}%)`;

}

async function loadTopCategories() {

    const firstDay =
    getSelectedMonthStart();

const lastDay =
    getSelectedMonthEnd();

    const { data, error } =
        await supabaseClient
            .from("transactions")
            .select(`
                amount,
                categories(name),
    subcategories(name)
            `)
            .gte(
            "transaction_date",
            firstDay
        )
        .lte(
            "transaction_date",
            lastDay
        );

    if(error){
        console.error(error);
        return;
    }

    const totals = {};

data.forEach(t => {

    const category =
        t.categories?.name || "Other";

    const subcategory =
        t.subcategories?.name || "Other";

    if(!totals[category]){

        totals[category] = {

            total: 0,

            subs: {}

        };

    }

    totals[category].total +=
        Number(t.amount);

    totals[category].subs[subcategory] =
        (totals[category].subs[subcategory] || 0)
        + Number(t.amount);

});

const sorted =
    Object.entries(totals)
    .sort(
        (a,b)=>
            b[1].total -
            a[1].total
    );


    
    let html = `
        <table>
            <tr>
                <th>Category</th>
                <th>Total</th>
            </tr>
    `;

sorted.forEach(([category, info]) => {

    html += `
        <tr
            style="
                font-weight:bold;
                background:#f5f5f5;
            ">
            <td>${category}</td>
            <td>${formatMKD(info.total)} MKD</td>
        </tr>
    `;

    const subcategories =
        Object.entries(info.subs)
        .sort(
            (a,b)=>
                b[1]-a[1]
        );

    subcategories.forEach(
        ([sub,total]) => {

        html += `
            <tr>
                <td
                    style="
                        padding-left:30px;
                        color:#666;
                    ">
                    • ${sub}
                </td>

                <td>
                    ${formatMKD(total)} MKD
                </td>
            </tr>
        `;

    });

});

    html += "</table>";

    document
        .getElementById("topCategories")
        .innerHTML = html;
}

async function loadExpenses() {
    const firstDay = getSelectedMonthStart();
    const lastDay = getSelectedMonthEnd();

    const { data, error } = await supabaseClient
        .from("transactions")
        .select(`*, categories(name), subcategories(name), accounts(name)`)
        .gte("transaction_date", firstDay)
        .lte("transaction_date", lastDay);

    if(error){ console.error(error); return; }

    const sortValue = t => {
        switch(expenseSortColumn){
            case "category": return (t.categories?.name || "").toLowerCase();
            case "subcategory": return (t.subcategories?.name || "").toLowerCase();
            case "amount": return Number(t.amount) || 0;
            case "account": return (t.accounts?.name || "").toLowerCase();
            case "note": return (t.note || "").toLowerCase();
            default: return t.transaction_date || "";
        }
    };

    data.sort((a,b) => {
        const av = sortValue(a), bv = sortValue(b);
        const result = av < bv ? -1 : av > bv ? 1 : 0;
        return expenseSortAscending ? result : -result;
    });

    const tbody = document.querySelector("#expensesTable tbody");
    tbody.innerHTML = "";
    data.forEach(t => {
        tbody.innerHTML += `
        <tr>
            <td>${t.transaction_date}</td>
            <td>${t.categories?.name || ""}</td>
            <td>${t.subcategories?.name || ""}</td>
            <td>${Number(t.amount).toFixed(0)} MKD</td>
            <td>${t.accounts?.name || ""}</td>
            <td>${t.note || ""}</td>
            <td>
                <button onclick="editExpense(${t.id})">Edit</button>
                <button onclick="deleteExpense(${t.id})">Delete</button>
            </td>
        </tr>`;
    });
}

function sortExpenses(column) {
    if(expenseSortColumn === column){
        expenseSortAscending = !expenseSortAscending;
    } else {
        expenseSortColumn = column;
        expenseSortAscending = column === "transaction_date" ? false : true;
    }
    loadExpenses();
}

async function editExpense(id) {
    const { data: transaction, error } = await supabaseClient
        .from("transactions").select("*").eq("id", id).single();
    if(error || !transaction){
        console.error(error);
        alert("Could not load this expense.");
        return;
    }

    const newDate = prompt("Expense date (YYYY-MM-DD):", transaction.transaction_date);
    if(newDate === null) return;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(newDate)){
        alert("Please enter the date in YYYY-MM-DD format.");
        return;
    }

    const newAmountText = prompt("Expense amount (MKD):", transaction.amount);
    if(newAmountText === null) return;
    const newAmount = Number(newAmountText);
    if(!Number.isFinite(newAmount) || newAmount <= 0){
        alert("Please enter a valid amount.");
        return;
    }

    const newNote = prompt("Note:", transaction.note || "");
    if(newNote === null) return;

    const oldAmount = Number(transaction.amount);
    const delta = oldAmount - newAmount;

    if(transaction.account_id && delta !== 0){
        const { data: account, error: accountError } = await supabaseClient
            .from("accounts").select("balance").eq("id", transaction.account_id).single();
        if(accountError || !account){
            console.error(accountError);
            alert("Could not load the account balance. Expense was not changed.");
            return;
        }
        const { error: accountUpdateError } = await supabaseClient
            .from("accounts").update({ balance: Number(account.balance) + delta })
            .eq("id", transaction.account_id);
        if(accountUpdateError){
            console.error(accountUpdateError);
            alert("Could not update the account balance. Expense was not changed.");
            return;
        }
    }

    const oldCreditMatch = (transaction.note || "").match(/^Recurring: (Credit\s*\d+)$/i);
    const newCreditMatch = (newNote || "").match(/^Recurring: (Credit\s*\d+)$/i);
    const creditNames = [...new Set([oldCreditMatch?.[1], newCreditMatch?.[1]].filter(Boolean).map(n => n.toLowerCase()))];

    for(const creditName of creditNames){
        const { data: credit, error: creditError } = await supabaseClient
            .from("credits").select("id,name,current_balance,monthly_payment,prepayment_balance")
            .ilike("name", creditName.replace(/\s+/g, "")).maybeSingle();
        if(creditError || !credit){
            alert(`Could not find linked credit ${creditName}. Expense was not changed.`);
            return;
        }

        const wasOldCredit = !!oldCreditMatch && oldCreditMatch[1].replace(/\s+/g, "").toLowerCase() === credit.name.replace(/\s+/g, "").toLowerCase();
        const isNewCredit = !!newCreditMatch && newCreditMatch[1].replace(/\s+/g, "").toLowerCase() === credit.name.replace(/\s+/g, "").toLowerCase();

        // Use the allocation saved with the original transaction. For older
        // transactions without allocation fields, only spaced names were
        // recognized by the previous app version.
        const legacyOldSplit = wasOldCredit && /Credit\s+\d+/i.test(oldCreditMatch[1])
            ? getCreditPaymentSplit(oldAmount, credit.monthly_payment)
            : { principalReduction: 0, prepaymentAdded: 0 };
        const oldSplit = wasOldCredit
            ? (
                transaction.credit_principal_amount !== null && transaction.credit_principal_amount !== undefined
                    ? {
                        principalReduction: Number(transaction.credit_principal_amount) || 0,
                        prepaymentAdded: Number(transaction.credit_prepayment_amount) || 0
                    }
                    : legacyOldSplit
              )
            : { principalReduction: 0, prepaymentAdded: 0 };
        const newSplit = isNewCredit ? getCreditPaymentSplit(newAmount, credit.monthly_payment) : { principalReduction: 0, prepaymentAdded: 0 };

        const nextCurrent = Number(credit.current_balance) + oldSplit.principalReduction - newSplit.principalReduction;
        const nextPrepayment = Number(credit.prepayment_balance || 0) - oldSplit.prepaymentAdded + newSplit.prepaymentAdded;

        if(nextCurrent < 0 || nextPrepayment < 0){
            alert("This edit would make a credit balance negative. No credit changes were saved.");
            return;
        }

        const { error: creditUpdateError } = await supabaseClient
            .from("credits")
            .update({ current_balance: nextCurrent, prepayment_balance: nextPrepayment })
            .eq("id", credit.id);
        if(creditUpdateError){
            console.error(creditUpdateError);
            alert("Could not update the linked credit balances.");
            return;
        }
    }

    const { error: updateError } = await supabaseClient
        .from("transactions")
        .update({
            transaction_date: newDate,
            amount: newAmount,
            note: newNote,
            credit_principal_amount: newCreditMatch ? getCreditPaymentSplit(newAmount, (await supabaseClient.from("credits").select("monthly_payment").ilike("name", newCreditMatch[1].replace(/\s+/g, "")).single()).data?.monthly_payment || 0).principalReduction : null,
            credit_prepayment_amount: newCreditMatch ? getCreditPaymentSplit(newAmount, (await supabaseClient.from("credits").select("monthly_payment").ilike("name", newCreditMatch[1].replace(/\s+/g, "")).single()).data?.monthly_payment || 0).prepaymentAdded : null
        })
        .eq("id", id);
    if(updateError){
        console.error(updateError);
        alert("Could not save the expense changes.");
        return;
    }

    loadDashboard(); loadNetWorth(); loadSavingsGoals(); loadAccounts();
    loadCredits(); loadExpenses(); loadSummary(); loadBudgetProgress();
    loadWeeklyGroceries(); loadTopCategories();
    alert("Expense updated successfully.");
    await refreshAccountViews();
}

async function deleteExpense(id) {
    if(!confirm("Delete this expense?")) return;

    const { data: transaction, error: transactionError } = await supabaseClient
        .from("transactions").select("amount,account_id,note,credit_principal_amount,credit_prepayment_amount").eq("id", id).single();
    if(transactionError || !transaction){
        console.error(transactionError);
        return;
    }

    if(transaction.account_id){
        const { data: account, error: accountError } = await supabaseClient
            .from("accounts").select("balance").eq("id", transaction.account_id).single();
        if(accountError || !account){ console.error(accountError); return; }

        const { error: accountUpdateError } = await supabaseClient
            .from("accounts").update({ balance: Number(account.balance) + Number(transaction.amount) })
            .eq("id", transaction.account_id);
        if(accountUpdateError){ console.error(accountUpdateError); return; }
    }

    const creditMatch = (transaction.note || "").match(/^Recurring: (Credit\s*\d+)$/i);
    if(creditMatch){
        const { data: credit, error: creditError } = await supabaseClient
            .from("credits").select("id,name,current_balance,monthly_payment,prepayment_balance")
            .ilike("name", creditMatch[1].replace(/\s+/g, "")).maybeSingle();
        if(creditError || !credit){
            alert("The linked credit could not be found. Please check its balance manually.");
        } else {
            const legacySplit = /Credit\s+\d+/i.test(creditMatch[1])
                ? getCreditPaymentSplit(Number(transaction.amount), credit.monthly_payment)
                : { principalReduction: 0, prepaymentAdded: 0 };
            const split = transaction.credit_principal_amount !== null && transaction.credit_principal_amount !== undefined
                ? {
                    principalReduction: Number(transaction.credit_principal_amount) || 0,
                    prepaymentAdded: Number(transaction.credit_prepayment_amount) || 0
                  }
                : legacySplit;
            const nextCurrent = Number(credit.current_balance) + split.principalReduction;
            const nextPrepayment = Number(credit.prepayment_balance || 0) - split.prepaymentAdded;
            if(nextPrepayment < 0){
                alert("This payment's prepayment has already been used or adjusted. Please reconcile the prepayment balance manually before deleting this expense.");
                return;
            }
            const { error: creditUpdateError } = await supabaseClient
                .from("credits")
                .update({ current_balance: nextCurrent, prepayment_balance: nextPrepayment })
                .eq("id", credit.id);
            if(creditUpdateError){ console.error(creditUpdateError); return; }
        }
    }

    const { error } = await supabaseClient.from("transactions").delete().eq("id", id);
    if(error){ console.error(error); return; }

    loadDashboard(); loadNetWorth(); loadSavingsGoals(); loadAccounts();
    loadCredits(); loadExpenses(); loadSummary(); loadBudgetProgress();
    loadWeeklyGroceries(); loadTopCategories();
    await refreshAccountViews();
}

async function loadDashboard() {

    const { data: accounts } =
    await supabaseClient
        .from("accounts")
        .select(`
            id,
            name,
            balance
        `);

    const availableCash =
    accounts
        .filter(a =>
            a.name === "Visa Debit"
            ||
            a.name === "Cash"
        )
        .reduce(
            (sum,a) =>
                sum +
                Number(a.balance),
            0
        );

document
    .getElementById(
        "availableCashCard"
    )
    .innerText =
    formatMKD(
        availableCash
    ) + " MKD";

    
    const firstDay =
    getSelectedMonthStart();

const lastDay =
    getSelectedMonthEnd();
    
    console.log(
        "Dashboard firstDay:",
        firstDay
    );
    // Load incomes

    const { data: incomes, error: incomeError } =
        await supabaseClient
            .from("incomes")
            .select("amount")
            .gte(
            "income_date",
            firstDay
        )
        .lte(
            "income_date",
            lastDay
        );

    if (incomeError) {
        console.error(incomeError);
        return;
    }

    let income = 0;

    incomes.forEach(i => {
        income += Number(i.amount);
    });

    // Load expenses

    const { data: expenses, error: expenseError } =
        await supabaseClient
            .from("transactions")
            .select("amount")
            .gte(
            "transaction_date",
            firstDay
        )
        .lte(
            "transaction_date",
            lastDay
        );

    if (expenseError) {
        console.error(expenseError);
        return;
    }

    let spent = 0;

    expenses.forEach(e => {
        spent += Number(e.amount);
    });
    
    const rre =
        await getRemainingRecurringExpenses();

    

    document
        .getElementById("incomeCard")
        .innerHTML =
        formatMKD(income) +
        " MKD";

    document
        .getElementById("spentCard")
        .innerHTML =
        formatMKD(spent) +
        " MKD";

    document
        .getElementById(
            "rreCard"
        )
        .innerText =
        formatMKD(rre)
        + " MKD";
        
}

async function loadIncomeSources() {

    const { data } =
        await supabaseClient
            .from("income_sources")
            .select("*")
            .order("id");

    const select =
        document.getElementById("incomeSource");

    select.innerHTML = "";

    data.forEach(s => {

        select.innerHTML += `
            <option value="${s.id}">
                ${s.name}
            </option>
        `;
    });

    loadIncomeSubcategories();
}

async function loadIncomeSubcategories() {

    const sourceId =
        document.getElementById("incomeSource").value;

    const { data } =
        await supabaseClient
            .from("income_subcategories")
            .select("*")
            .eq("source_id", sourceId);

    const select =
        document.getElementById("incomeSubcategory");

    select.innerHTML = "";

    data.forEach(s => {

        select.innerHTML += `
            <option value="${s.id}">
                ${s.name}
            </option>
        `;
    });
}

async function saveIncome() {

    const accountId =
    Number(
        document.getElementById("incomeAccount").value
    );

const { data: account } =
    await supabaseClient
        .from("accounts")
        .select("*")
        .eq("id", accountId)
        .single();

const amount =
    Number(
        document.getElementById("incomeAmount").value
    );
    
    const { error } =
        await supabaseClient
            .from("incomes")
            .insert({

                income_date:
                    document.getElementById("incomeDate").value,

                amount: amount,

                source_id:
                    Number(
                        document.getElementById("incomeSource").value
                    ),

                subcategory_id:
                    Number(
                        document.getElementById("incomeSubcategory").value
                    ),
account_id:
    Number(
        document.getElementById(
            "incomeAccount"
        ).value
    ),
                note:
                    document.getElementById("incomeNote").value
            });

    if(error){
        console.error(error);
        return;
    }

    await supabaseClient
        .from("accounts")
        .update({
            balance:
                Number(account.balance)
                + amount
        })
        .eq("id", accountId);

    alert("Income Saved");

loadIncomeAccounts();

document.getElementById("incomeAmount").value = "";
document.getElementById("incomeNote").value = "";

    loadAccounts();
    loadSavingsGoals();
    loadNetWorth();
    loadDashboard();
    loadIncomeHistory();
    loadIncomeBreakdown();
    loadBudgetProgress();
    loadWeeklyGroceries();
    loadAdditionalIncome();
    calculateBonusPlan();
    await refreshAccountViews();
}

async function loadIncomeHistory() {

const firstDay =
    getSelectedMonthStart();

const lastDay =
    getSelectedMonthEnd();
    
    
    const { data, error } =
        await supabaseClient
            .from("incomes")
            .select(`
                *,
                income_sources(name),
                income_subcategories(name),
                accounts(name)
            `)
        .gte(
    "income_date",
    firstDay
)
.lte(
    "income_date",
    lastDay
)    
        .order("income_date", {
                ascending: false
            });

    if (error) {
        console.error(error);
        return;
    }

    const tbody =
        document.querySelector("#incomeTable tbody");

    tbody.innerHTML = "";

    data.forEach(i => {

        tbody.innerHTML += `
        <tr>
            <td>${i.income_date}</td>
            <td>${i.income_sources?.name || ""}</td>
            <td>${i.income_subcategories?.name || ""}</td>
            <td>${Number(i.amount).toFixed(0)} MKD</td>
            <td>${i.note || ""}</td>
            <td>${i.accounts?.name || ""}</td>
            <td>
                <button onclick="deleteIncome(${i.id})">
                    Delete
                </button>
            </td>
        </tr>
        `;
    });
}

async function deleteIncome(id) {

    if (!confirm("Delete this income?"))
        return;

    const { data: income } =
        await supabaseClient
            .from("incomes")
            .select(`
                amount,
                account_id
            `)
            .eq("id", id)
            .single();

    if(
        income?.account_id
    ){

        const { data: account } =
            await supabaseClient
                .from("accounts")
                .select("balance")
                .eq(
                    "id",
                    income.account_id
                )
                .single();

        await supabaseClient
            .from("accounts")
            .update({

                balance:
                    Number(account.balance)
                    -
                    Number(income.amount)

            })
            .eq(
                "id",
                income.account_id
            );
    }

    const { error } =
        await supabaseClient
            .from("incomes")
            .delete()
            .eq("id", id);

    if (error) {
        console.error(error);
        return;
    }

    loadIncomeHistory();
    loadAccounts();
    loadNetWorth();
    loadSavingsGoals();
    loadDashboard();
    loadIncomeBreakdown();
    loadBudgetProgress();
    loadWeeklyGroceries();
    loadAdditionalIncome();
    calculateBonusPlan();
}

async function loadIncomeBreakdown() {

    const firstDay =
    getSelectedMonthStart();

const lastDay =
    getSelectedMonthEnd();

    const { data, error } =
        await supabaseClient
            .from("incomes")
            .select(`
                amount,
                income_subcategories(name)
            `)
            .gte(
            "income_date",
            firstDay
        )
        .lte(
            "income_date",
            lastDay
        );

    if(error){
        console.error(error);
        return;
    }

    const totals = {};

    let grandTotal = 0;

    data.forEach(i => {

        const name =
            i.income_subcategories?.name || "Other";

        totals[name] =
            (totals[name] || 0)
            + Number(i.amount);

        grandTotal += Number(i.amount);

    });

    let html = "<table>";

    html += `
        <tr>
            <th>Type</th>
            <th>Amount / %</th>
        </tr>
    `;

    Object.entries(totals)
    .sort((a,b)=>b[1]-a[1])
    .forEach(([name,total]) => {

        const percent =
            grandTotal > 0
            ? (total / grandTotal) * 100
            : 0;

        html += `
            <tr>
                <td>${name}</td>
                <td>
                    ${formatMKD(total)} MKD / 
                    
                    <small style="color:#666;">
    ${percent.toFixed(1).replace(".", ",")}%
</small>
                </td>
            </tr>
        `;
    });

    html += `
        <tr style="font-weight:bold">
            <td>TOTAL</td>
            <td>${formatMKD(grandTotal)} MKD</td>
        </tr>
    `;

    html += "</table>";

    document
        .getElementById("incomeBreakdown")
        .innerHTML = html;
}

async function getRemainingRecurringExpenses() {

    const { data } =
        await supabaseClient
            .from("recurring_expenses")
            .select("*")
            .eq("active", true);

    const currentMonth =
        new Date().getMonth() + 1;

    const firstDay =
        getCurrentMonthStart();

    const { data: paidTransactions } =
        await supabaseClient
            .from("transactions")
            .select(`
                amount,
                note
            `)
            .gte(
                "transaction_date",
                firstDay
            );

    let planned = 0;
    let paid = 0;

    data.forEach(r => {

        if(r.seasonal){

            const active =

                r.start_month <= r.end_month

                ? (
                    currentMonth >= r.start_month &&
                    currentMonth <= r.end_month
                )

                : (
                    currentMonth >= r.start_month ||
                    currentMonth <= r.end_month
                );

            if(!active)
                return;
        }

        planned +=
            Number(r.amount);

        const paidTransaction =
            paidTransactions.find(t =>
                (t.note || "")
                ===
                `Recurring: ${r.name}`
            );

        if(paidTransaction){

            paid +=
                Number(
                    paidTransaction.amount
                );
        }
    });

    return planned - paid;
}


async function loadWeeklyGroceries() {

const firstDay =
    getSelectedMonthStart();

const lastDay =
    getSelectedMonthEnd();

    const { data, error } =
        await supabaseClient
            .from("transactions")
            .select(`
                transaction_date,
                amount,
                category_id,
                categories(name)
            `)
            .gte(
                "transaction_date",
                firstDay
            )
            .lte(
                "transaction_date",
                lastDay
            );
console.log(
    "Weekly Groceries:",
    firstDay,
    "->",
    lastDay
);
    if(error){
        console.error(error);
        return;
    }

    const weeks = {
        1:0,
        2:0,
        3:0,
        4:0,
        5:0
    };

    data.forEach(t => {

        if(t.categories?.name !== "Groceries")
            return;

        const day =
            new Date(t.transaction_date)
                .getDate();

        const week =
            Math.ceil(day / 7);

        weeks[week] +=
            Number(t.amount);
    });

    let total = 0;

    let html = `
        <table>
            <tr>
                <th>Week</th>
                <th>Total</th>
            </tr>
    `;

    for(let i=1;i<=5;i++){

        total += weeks[i];

        let weekClass = "week-good";

if(weeks[i] > 4000){
    weekClass = "week-warning";
}

if(weeks[i] > 6000){
    weekClass = "week-danger";
}

html += `
<tr>
    <td>Week ${i}</td>
    <td class="${weekClass}">
        ${formatMKD(weeks[i])} MKD
    </td>
</tr>
`;
    }

    html += `
        <tr style="font-weight:bold">
            <td>TOTAL</td>
            <td>${formatMKD(total)} MKD</td>
        </tr>
    `;

    html += "</table>";

const GROCERY_BUDGET = 15000;

const groceryPercent =
    (total / GROCERY_BUDGET) * 100;

    const groceryBar =
    document.getElementById("groceryBar");

groceryBar.style.width =
    Math.min(groceryPercent, 100) + "%";

if(groceryPercent >= 100){
    groceryBar.style.background = "red";
}
else if(groceryPercent >= 80){
    groceryBar.style.background = "orange";
}
else{
    groceryBar.style.background = "green";
}
    


document
    .getElementById("groceryBudget")
    .innerHTML =
    `${formatMKD(total)} / ${formatMKD(GROCERY_BUDGET)} MKD (${groceryPercent.toFixed(1).replace(".", ",")}%)`;

    
    document
        .getElementById("weeklyGroceries")
        .innerHTML = html;
}

async function loadCredits() {
    const { data, error } = await supabaseClient
        .from("credits").select("*").order("monthly_payment", { ascending: false });

    if(error){
        console.error(error);
        return;
    }

    let totalDebt = 0;
    let totalPrepayment = 0;
    let totalMonthly = 0;
    let html = "";

    data.forEach(c => {
        const original = Number(c.original_amount) || 0;
        const current = Number(c.current_balance) || 0;
        const monthly = Number(c.monthly_payment) || 0;
        const prepayment = Number(c.prepayment_balance) || 0;
        const adjustedRemaining = Math.max(0, current - prepayment);
        const paidPercent = original > 0
            ? Math.min(100, Math.max(0, ((original - current) / original) * 100))
            : 0;
        const adjustedPaidPercent = original > 0
            ? Math.min(100, Math.max(0, ((original - adjustedRemaining) / original) * 100))
            : 0;
        const coveredInstalments = monthly > 0 ? Math.floor(prepayment / monthly) : 0;
        const partialPrepayment = monthly > 0 ? prepayment % monthly : prepayment;
        const adjustedEnd = prepayment >= current && current > 0
            ? "Eligible for closure"
            : (c.end_date || "—");

        totalDebt += current;
        totalPrepayment += prepayment;
        totalMonthly += monthly;

        html += `
            <div class="credit-card">
                <div class="credit-title">${c.name}</div>
                <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;align-items:start;">
                    <div style="border:1px solid #ddd;border-radius:10px;padding:10px;min-width:0;">
                        <strong>Bank figures</strong>
                        <div class="credit-progress">
                            <div class="credit-fill" style="width:${paidPercent}%"></div>
                        </div>
                        <strong>${paidPercent.toFixed(1).replace(".", ",")}% Paid</strong>
                        <br>
                        <small style="color:#666;">${formatMKD(original)} → ${formatMKD(current)}</small>
                        <br>
                        Remaining: ${formatMKD(current)} MKD
                        <br>
                        Monthly: ${formatMKD(monthly)} MKD
                        <br>
                        End: ${c.end_date || "—"}
                    </div>
                    <div style="border:1px solid #ddd;border-radius:10px;padding:10px;min-width:0;">
                        <strong>After prepayments</strong>
                        <div class="credit-progress">
                            <div class="credit-fill" style="width:${adjustedPaidPercent}%"></div>
                        </div>
                        <strong>${adjustedPaidPercent.toFixed(1).replace(".", ",")}% Paid</strong>
                        <br>
                        <small style="color:#666;">${formatMKD(original)} → ${formatMKD(adjustedRemaining)}</small>
                        <br>
                        Remaining: ${formatMKD(adjustedRemaining)} MKD
                        <br>
                        Prepayment: <span style="color:#16803c;font-weight:600;">${formatMKD(prepayment)} MKD</span>
                        <br>
                        Monthly: ${formatMKD(monthly)} MKD
                        <br>
                        End: ${adjustedEnd}
                        <br>
                        <small style="color:#666;">${coveredInstalments} full instalment(s) covered${partialPrepayment > 0 ? ` + ${formatMKD(partialPrepayment)}` : ""}</small>
                    </div>
                </div>
            </div>
        `;
    });

    const overview = `
        <div class="credit-card">
            <h3>Overview</h3>
            Total Debt: <strong>${formatMKD(totalDebt)} MKD</strong>
            <br>
            Total Prepayments: <strong style="color:#16803c;">${formatMKD(totalPrepayment)} MKD</strong>
            <br>
            Debt after prepayments: <strong>${formatMKD(Math.max(0, totalDebt - totalPrepayment))} MKD</strong>
            <br>
            Monthly Payments: <strong>${formatMKD(totalMonthly)} MKD</strong>
        </div>
    `;

    document.getElementById("creditTracker").innerHTML = overview + html;
}

// ---------------------------------------------------------
// MONTHLY ACCOUNT RECONCILIATION
// Differences are stored separately from normal transactions.
// This keeps adjustments auditable and prevents them appearing
// as ordinary spending in monthly reports.
// ---------------------------------------------------------

// Refresh every view that depends on account balances.
async function refreshAccountViews() {
    await Promise.all([
        loadDashboard(),             // Available Cash and dashboard totals
        loadAccounts(),              // Accounts & Funds
        loadNetWorth(),
        loadSavingsGoals(),
        loadAccountReconciliation() // App balances in reconciliation
    ]);
}

function getLocalDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}

async function loadAccountReconciliation() {
    const container = document.getElementById("accountReconciliation");
    if (!container) return;

    const [{ data: accounts, error: accountsError }, { data: history, error: historyError }] =
        await Promise.all([
            supabaseClient.from("accounts").select("id,name,account_type,balance").order("id"),
            supabaseClient.from("account_reconciliations")
                .select("*")
                .order("created_at", { ascending: false })
                .limit(30)
        ]);

    if (accountsError || historyError) {
        console.error("Reconciliation loading error:", accountsError || historyError);
        container.innerHTML = '<p style="color:#c0392b">Could not load reconciliation. Check that the account_reconciliations table has been created in Supabase.</p>';
        return;
    }

    const now = new Date();
    const monthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const currentMonthRecords = (history || []).filter(r =>
        String(r.reconciliation_date || "").slice(0, 7) === monthKey &&
        r.status === "confirmed"
    );
    const reconciledIds = new Set(currentMonthRecords.map(r => Number(r.account_id)));
    const pendingCount = (accounts || []).filter(a => !reconciledIds.has(Number(a.id))).length;

    const accountRows = (accounts || []).map(account => {
        const checked = reconciledIds.has(Number(account.id));
        return `
            <tr>
                <td>
                    <strong>${account.name}</strong>
                    <br><small style="color:#777">${account.account_type || ""}</small>
                </td>
                <td style="white-space:nowrap">${formatMKD(Number(account.balance || 0))} MKD</td>
                <td>
                    <input type="number" step="0.01" min="0"
                        id="reconcileActual${account.id}"
                        placeholder="Enter actual balance"
                        style="width:145px;max-width:100%">
                </td>
                <td>
                    ${checked
                        ? '<span style="color:green;font-weight:bold">✓ Checked</span>'
                        : '<span style="color:#b7791f">Pending</span>'}
                </td>
                <td>
                    <button type="button" onclick="saveAccountReconciliation(${account.id})">
                        ${checked ? "Reconcile again" : "Confirm"}
                    </button>
                </td>
            </tr>
        `;
    }).join("");

    const accountNames = Object.fromEntries((accounts || []).map(a => [Number(a.id), a.name]));
    const latestConfirmedByAccount = new Map();
    (history || []).filter(r => r.status === "confirmed").forEach(r => {
        const id = Number(r.account_id);
        if (!latestConfirmedByAccount.has(id)) latestConfirmedByAccount.set(id, r.id);
    });

    const historyRows = (history || []).map(record => {
        const difference = Number(record.difference || 0);
        const canUndo = record.status === "confirmed" &&
            latestConfirmedByAccount.get(Number(record.account_id)) === record.id;
        return `
            <tr>
                <td>${record.reconciliation_date}</td>
                <td>${accountNames[Number(record.account_id)] || ("Account #" + record.account_id)}</td>
                <td>${formatMKD(Number(record.previous_balance || 0))}</td>
                <td>${formatMKD(Number(record.actual_balance || 0))}</td>
                <td style="color:${difference < 0 ? "#c0392b" : difference > 0 ? "#16803c" : "inherit"}">
                    ${difference > 0 ? "+" : ""}${formatMKD(difference)} MKD
                </td>
                <td>
                    ${record.status === "reversed"
                        ? '<span style="color:#777">Undone</span>'
                        : canUndo
                            ? `<button type="button" class="delete-btn" onclick="undoAccountReconciliation(${record.id})">Undo</button>`
                            : '<span style="color:green">Confirmed</span>'}
                </td>
            </tr>
        `;
    }).join("");

    container.innerHTML = `
        <p style="color:#666;margin-top:0">
            Enter the real balance shown by each bank or the cash you have counted.
            The app compares it with the recorded balance. No changes are made until you confirm.
        </p>
        <div style="padding:10px 12px;margin-bottom:12px;border-radius:8px;background:${pendingCount ? "#fff3cd" : "#e8f5e9"}">
            ${pendingCount
                ? `<strong>${pendingCount} account(s) still need checking</strong> for ${now.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}. Suggested check: 1st–3rd of the month.`
                : `<strong style="color:green">All accounts reconciled for this month.</strong>`}
            <br><small>You can reconcile again or undo the latest reconciliation at any time.</small>
        </div>
        <div style="overflow-x:auto">
            <table>
                <thead>
                    <tr><th>Account</th><th>App balance</th><th>Actual balance</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>${accountRows}</tbody>
            </table>
        </div>
        <h3 style="margin-top:22px">Reconciliation History</h3>
        ${historyRows
            ? `<div style="overflow-x:auto"><table>
                <thead><tr><th>Date</th><th>Account</th><th>Before</th><th>Actual</th><th>Difference</th><th>Action</th></tr></thead>
                <tbody>${historyRows}</tbody>
            </table></div>`
            : '<p style="color:#777">No reconciliations recorded yet.</p>'}
        <small style="color:#777">Undo is available for the latest confirmed reconciliation of each account. It reverses only that adjustment and preserves transactions entered afterwards.</small>
    `;
}

async function saveAccountReconciliation(accountId) {
    const input = document.getElementById(`reconcileActual${accountId}`);
    if (!input || input.value.trim() === "") {
        alert("Please enter the actual account balance.");
        return;
    }

    const actualBalance = Number(input.value);
    if (!Number.isFinite(actualBalance) || actualBalance < 0) {
        alert("Please enter a valid balance (zero or greater).");
        return;
    }

    const { data: account, error: accountError } = await supabaseClient
        .from("accounts")
        .select("id,name,balance")
        .eq("id", accountId)
        .single();

    if (accountError || !account) {
        console.error(accountError);
        alert("Could not load this account. No changes were made.");
        return;
    }

    const previousBalance = Number(account.balance || 0);
    const difference = Number((actualBalance - previousBalance).toFixed(2));
    const reconciliationDate = getLocalDateString();

    const { data: record, error: insertError } = await supabaseClient
        .from("account_reconciliations")
        .insert({
            account_id: accountId,
            reconciliation_date: reconciliationDate,
            previous_balance: previousBalance,
            actual_balance: actualBalance,
            difference,
            status: "confirmed"
        })
        .select()
        .single();

    if (insertError || !record) {
        console.error(insertError);
        alert("Could not save the reconciliation record. Check the Supabase table and permissions.");
        return;
    }

    const { error: updateError } = await supabaseClient
        .from("accounts")
        .update({ balance: actualBalance })
        .eq("id", accountId);

    if (updateError) {
        console.error(updateError);
        await supabaseClient.from("account_reconciliations").delete().eq("id", record.id);
        alert("The account balance could not be updated. The reconciliation record was cancelled.");
        return;
    }

    alert(`${account.name} reconciled successfully. Difference: ${formatMKD(difference)} MKD`);
    await refreshAccountViews();
}

async function undoAccountReconciliation(reconciliationId) {
    if (!confirm("Undo this reconciliation? Only its adjustment will be reversed. Transactions entered afterwards will remain unchanged.")) {
        return;
    }

    const { data: record, error: recordError } = await supabaseClient
        .from("account_reconciliations")
        .select("*")
        .eq("id", reconciliationId)
        .single();

    if (recordError || !record || record.status !== "confirmed") {
        alert("This reconciliation is not available to undo.");
        return;
    }

    const { data: latest, error: latestError } = await supabaseClient
        .from("account_reconciliations")
        .select("id")
        .eq("account_id", record.account_id)
        .eq("status", "confirmed")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (latestError || !latest || Number(latest.id) !== Number(record.id)) {
        alert("Only the latest confirmed reconciliation for this account can be undone. Undo newer reconciliations first.");
        return;
    }

    const { data: account, error: accountError } = await supabaseClient
        .from("accounts")
        .select("balance")
        .eq("id", record.account_id)
        .single();

    if (accountError || !account) {
        alert("Could not load the account balance. No changes were made.");
        return;
    }

    const reversedBalance = Number((Number(account.balance || 0) - Number(record.difference || 0)).toFixed(2));

    const { error: statusError } = await supabaseClient
        .from("account_reconciliations")
        .update({ status: "reversed" })
        .eq("id", record.id)
        .eq("status", "confirmed");

    if (statusError) {
        console.error(statusError);
        alert("Could not mark the reconciliation as reversed. No balance was changed.");
        return;
    }

    const { error: balanceError } = await supabaseClient
        .from("accounts")
        .update({ balance: reversedBalance })
        .eq("id", record.account_id);

    if (balanceError) {
        console.error(balanceError);
        await supabaseClient.from("account_reconciliations")
            .update({ status: "confirmed" })
            .eq("id", record.id);
        alert("Could not reverse the account balance. The reconciliation was restored to confirmed status.");
        return;
    }

    alert("Reconciliation undone. You can now enter the missing expense and reconcile the account again.");
    await Promise.all([loadAccountReconciliation(), loadAccounts(), loadNetWorth(), loadSavingsGoals()]);
}

async function loadAccounts() {

    const { data, error } =
        await supabaseClient
            .from("accounts")
            .select("*")
            .order("id");

    if(error){
        console.error(error);
        return;
    }

    let total = 0;

    let html = "";

    data.forEach(a => {

        total += Number(a.balance);

        const icons = {
            "Visa Debit": "🏦",
            "MasterCard": "🛟",
            "Visa Classic": "📺",
            "MasterHappy": "🎁",
            "Cash": "💵",
    "Bonus Reserve": "🎯",
    "Vacation Fund": "✈️",
    "Investment Fund": "📈"
        };

        const icon =
            icons[a.name] || "💰";

        html += `
            <div class="account-card">

                <strong>
                    ${icon} ${a.name}
                </strong>

                <div class="account-balance">
    Balance:
    ${formatMKD(a.balance)}
    MKD
</div>

                <div class="account-purpose">
                    ${a.purpose}
                </div>

            </div>
        `;
    });

    html =
        `
        <div class="account-card">

            <h3>Overview</h3>

Total Available:
<strong>
    ${formatMKD(total)}
    MKD
</strong>

        </div>
        `
        + html;

    document
        .getElementById("accountsTracker")
        .innerHTML = html;
}
async function loadTransferAccounts() {

    const { data, error } =
        await supabaseClient
            .from("accounts")
            .select("*")
            .order("name");

    if(error){
        console.error(error);
        return;
    }

    const from =
        document.getElementById("fromAccount");

    const to =
        document.getElementById("toAccount");

    from.innerHTML = "";
    to.innerHTML = "";

    data.forEach(a => {

        from.innerHTML += `
            <option value="${a.id}">
                ${a.name}
            </option>
        `;

        to.innerHTML += `
            <option value="${a.id}">
                ${a.name}
            </option>
        `;
    });
}
async function saveTransfer() {

    const amount =
        Number(
            document.getElementById("transferAmount").value
        );

    const fromId =
        Number(
            document.getElementById("fromAccount").value
        );

    const toId =
        Number(
            document.getElementById("toAccount").value
        );

    if(fromId === toId){

        alert(
            "Source and destination cannot be the same."
        );

        return;
    }

    const { data: fromAccount } =
        await supabaseClient
            .from("accounts")
            .select("*")
            .eq("id", fromId)
            .single();

    const { data: toAccount } =
        await supabaseClient
            .from("accounts")
            .select("*")
            .eq("id", toId)
            .single();

    if(amount > fromAccount.balance){

        alert(
            "Insufficient balance."
        );

        return;
    }

    await supabaseClient
        .from("account_transfers")
        .insert({

            transfer_date:
                document.getElementById("transferDate").value,

            from_account_id:
                fromId,

            to_account_id:
                toId,

            amount:
                amount,

            note:
                document.getElementById("transferNote").value
        });

    await supabaseClient
        .from("accounts")
        .update({
            balance:
                Number(fromAccount.balance)
                - amount
        })
        .eq("id", fromId);

    await supabaseClient
        .from("accounts")
        .update({
            balance:
                Number(toAccount.balance)
                + amount
        })
        .eq("id", toId);

    alert("Transfer Complete");

    loadAccounts();
    loadSavingsGoals();
    loadTransferHistory();
    await refreshAccountViews();
}
async function loadTransferHistory() {

const firstDay =
    getSelectedMonthStart();

const lastDay =
    getSelectedMonthEnd();
    

    
    const { data, error } =
        await supabaseClient
            .from("account_transfers")
            .select(`
                *,
                from_account:from_account_id(name),
                to_account:to_account_id(name)
            `)
            .gte(
            "transfer_date",
            firstDay
        )
        .lte(
            "transfer_date",
            lastDay
        ).order(
                "transfer_date",
                {
                    ascending:false
                }
            );

    if(error){
        console.error(error);
        return;
    }

    const tbody =
        document.querySelector(
            "#transferTable tbody"
        );

    tbody.innerHTML = "";

    data.forEach(t => {

        tbody.innerHTML += `
        <tr>
            <td>${t.transfer_date}</td>
            <td>${t.from_account?.name}</td>
            <td>${t.to_account?.name}</td>
            <td>${formatMKD(t.amount)} MKD</td>
            <td>${t.note || ""}</td>
            <td>
    <button
        onclick="deleteTransfer(${t.id})">
        Delete
    </button>
</td>
        </tr>
        `;
    });
}
async function deleteTransfer(id) {

    if(
        !confirm(
            "Delete this transfer?"
        )
    )
        return;

    const { data: transfer, error }
        = await supabaseClient
            .from("account_transfers")
            .select("*")
            .eq("id", id)
            .single();

    if(error){
        console.error(error);
        return;
    }

    const amount =
        Number(transfer.amount);

    // restore source account

    const { data: fromAccount }
        = await supabaseClient
            .from("accounts")
            .select("balance")
            .eq(
                "id",
                transfer.from_account_id
            )
            .single();

    await supabaseClient
        .from("accounts")
        .update({

            balance:
                Number(
                    fromAccount.balance
                )
                + amount

        })
        .eq(
            "id",
            transfer.from_account_id
        );

    // remove from destination account

    const { data: toAccount }
        = await supabaseClient
            .from("accounts")
            .select("balance")
            .eq(
                "id",
                transfer.to_account_id
            )
            .single();

    await supabaseClient
        .from("accounts")
        .update({

            balance:
                Number(
                    toAccount.balance
                )
                - amount

        })
        .eq(
            "id",
            transfer.to_account_id
        );

    // delete transfer record

const { error: deleteError } =
    await supabaseClient
        .from("account_transfers")
        .delete()
        .eq("id", id);

console.log(
    "Delete Error:",
    deleteError
);

    loadAccounts();
    loadNetWorth();
    loadSavingsGoals();
    
    await loadTransferHistory()

    
    await refreshAccountViews();
}
updateMonthLabel();

loadIncomeSources();
loadCategories();
loadExpenseAccounts();
loadIncomeAccounts();

loadDashboard();
loadSummary();
loadExpenses();
loadRecurringExpenses();
loadRecurringSummary();
loadIncomeHistory();
loadIncomeBreakdown();
loadBudgetProgress();
loadWeeklyGroceries();
loadTopCategories();

loadCredits();
loadAccounts();
loadNetWorth();
loadSavingsGoals();
loadAccountReconciliation();
loadAdditionalIncome();


loadTransferAccounts();
loadTransferHistory();




document
    .getElementById("date")
    .valueAsDate = new Date();

document
.getElementById("incomeSource")
.addEventListener(
    "change",
    loadIncomeSubcategories
);

document
.getElementById("transferDate")
.valueAsDate =
new Date();

document
.getElementById("incomeDate")
.valueAsDate =
new Date();

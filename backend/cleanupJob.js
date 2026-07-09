import cron from "node-cron";
import Booking from "./models/Booking.js";


// "Днес" по българско време (Render-сървърът работи в UTC, а датите
// в календара са в българско локално време), после -7 дни на календарно ниво
function getSofiaCutoffStr() {
  const todayStr = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Sofia',
    year: 'numeric', month: '2-digit', day: '2-digit'
  }).format(new Date()); // "YYYY-MM-DD" по Sofia календар

  const [ty, tm, td] = todayStr.split('-').map(Number);
  const cutoff = new Date(Date.UTC(ty, tm - 1, td - 7));

  const y = cutoff.getUTCFullYear();
  const m = String(cutoff.getUTCMonth() + 1).padStart(2, '0');
  const d = String(cutoff.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

async function deleteOldBookings() {
  try {
    // полето date е String във формат YYYY-MM-DD, затова сравняваме
    // срещу низ (лексикографски еквивалентно на хронологично за този формат),
    // а не срещу Date обект
    const cutoffStr = getSofiaCutoffStr();

    // 🔥 ИЗТРИВАМЕ ВСИЧКО ПРЕДИ ПОВЕЧЕ ОТ 7 ДНИ ОТ ДНЕС
    // (остават резервациите от изминалата седмица + всички предстоящи)
    const result = await Booking.deleteMany({
      date: { $lt: cutoffStr }
    });

    console.log(
      `🧹 Изтрити ${result.deletedCount} резервации преди ${cutoffStr}`
    );

  } catch (err) {
    console.error("⚠️ Грешка при изтриване:", err.message);
  }
}

// Настройваме задачата да се изпълнява всяка неделя в 12:00 на обяд (българско време)
export function startCleanupJob() {
  cron.schedule("0 12 * * 0", () => {
    console.log("🕛 Стартира почистване на стари резервации...");
    deleteOldBookings();
  }, { timezone: "Europe/Sofia" });

  console.log("✅ Планирано почистване: всяка неделя в 12:00 (Europe/Sofia).");
}

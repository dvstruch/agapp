export default function OfflinePage() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 text-center">
      <h1 className="text-xl font-semibold">Нет подключения к интернету</h1>
      <p className="max-w-sm text-neutral-500">
        Похоже, вы офлайн. Ранее открытые раскраски и страницы доступны из кэша —
        попробуйте открыть их из раздела «Мои раскраски» или «Недавно открытые».
      </p>
    </div>
  )
}

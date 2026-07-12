import { LoadingBlock } from "@/components/ui/empty-state";

export default function Loading() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <LoadingBlock label="در حال بارگذاری صفحه..." />
    </div>
  );
}

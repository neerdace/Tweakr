import CursorGlow from "@/components/CursorGlow";
import StoreFooter from "@/components/StoreFooter";
import StoreHeader from "@/components/StoreHeader";

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <CursorGlow />
      <StoreHeader />
      {children}
      <StoreFooter />
    </>
  );
}

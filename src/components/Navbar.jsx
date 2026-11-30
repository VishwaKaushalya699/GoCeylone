import TopNav from "./ui/TopNav";

export function BrandLogo({ className = "h-10 w-10 rounded-full object-contain transition-transform hover:scale-105 border border-cyan-500/30" }) {
  return (
    <img
      src="/logo.png"
      alt="GoCeylon Logo"
      className={className}
    />
  );
}

export default TopNav;
export * from "./ui/TopNav";

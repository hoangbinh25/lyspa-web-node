import Dashboard from "@/components/dashboard";

export default function Home() {
  const userData = {
    email: "",
    name: "",
    role: "",
  };

  return <Dashboard user={userData} />;
}

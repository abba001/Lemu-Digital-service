import { useEffect, useState } from 'react';
import AdminDashboard from '@/components/AdminDashboard';
import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import Courses from '@/components/Courses';
import Academy from '@/components/Academy';
import Services from '@/components/Services';
import About from '@/components/About';
import Pricing from '@/components/Pricing';
import WhyChooseUs from '@/components/WhyChooseUs';
import Contact from '@/components/Contact';
import Footer from '@/components/Footer';

function App() {
  const isAdminPath = () => window.location.pathname.replace(/\/+$/, '') === '/admin';
  const [adminRoute, setAdminRoute] = useState(() => isAdminPath() || window.location.hash === '#admin');

  useEffect(() => {
    const handleLocationChange = () => setAdminRoute(isAdminPath() || window.location.hash === '#admin');
    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  if (adminRoute) {
    return <AdminDashboard />;
  }

  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <main>
        <Hero />
        <Courses />
        <Academy />
        <Services />
        <About />
        <Pricing />
        <WhyChooseUs />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}

export default App;

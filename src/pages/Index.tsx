import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Shield, Clock, Award, Phone, Wrench, Car, MessageCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { ServiceCard } from "@/components/services/ServiceCard";
import { services } from "@/data/services";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar transparentOnHero />
      <a
        href="https://wa.me/254729219485"
        target="_blank"
        rel="noopener noreferrer"
        className="fixed right-4 bottom-4 z-50 flex items-center gap-2 rounded-full bg-[#25D366] text-white px-4 py-3 shadow-elevated hover:bg-[#1EBE5D] transition-transform hover:-translate-y-1"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="text-sm font-semibold">Text us on WhatsApp</span>
      </a>
      
      {/* Hero Section */}
      <section id="hero-section" className="relative pt-20 lg:pt-24 overflow-hidden">
        <div className="absolute inset-0" aria-hidden>
          <picture className="block w-full h-full">
            <source media="(max-width: 768px)" srcSet="/hero-roadside-mobile.png" />
            <img
              src="/hero-roadside.png"
              alt=""
              className="w-full h-full object-cover"
              loading="eager"
            />
          </picture>
        </div>
        <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/55 to-background/70" />
        <div className="absolute inset-0 bg-gradient-glow opacity-60" />
        
        <div className="relative container mx-auto px-4 py-16 lg:py-24">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
              className="space-y-4"
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-medium">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                </span>
                24/7 Emergency Service Available
              </div>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight">
                Expert Mechanics{" "}
                <span className="text-gradient">At Your Doorstep</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
                From emergency roadside assistance to complete auto repairs, our certified technicians bring the garage to you. Fast, reliable, and professional service.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <Button variant="hero" size="xl" asChild>
                <Link to="/request">
                  Request Mechanic
                  <ArrowRight className="w-5 h-5 ml-2" />
                </Link>
              </Button>
              <Button variant="glass" size="xl" asChild>
                <a href="tel:+254729219485">
                  <Phone className="w-5 h-5 mr-2" />
                  Call Now: 24/7
                </a>
              </Button>
            </motion.div>
          </div>
        </div>

        {/* Trust Badges */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="relative container mx-auto px-4 pb-16"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {[
              { icon: Clock, title: "30 Min Response", desc: "Quick arrival guaranteed" },
              { icon: Shield, title: "Licensed & Insured", desc: "Certified professionals" },
              { icon: Award, title: "5-Star Rated", desc: "Trusted by thousands" },
            ].map((item, idx) => (
              <div
                key={idx}
                className="flex items-center gap-4 p-4 rounded-xl glass"
              >
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
                  <item.icon className="w-6 h-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground">{item.title}</h3>
                  <p className="text-sm text-muted-foreground">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      {/* How It Works */}
      <section className="py-16 lg:py-24">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                How It <span className="text-gradient">Works</span>
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Getting help is simple. Follow these three easy steps.
              </p>
            </motion.div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {[
              {
                step: "01",
                title: "Request Service",
                description: "Fill out our simple form with your car details and service needs. Include your location for quick dispatch.",
              },
              {
                step: "02",
                title: "Mechanic Assigned",
                description: "Our admin reviews your request and assigns the best available mechanic. Track them in real-time.",
              },
              {
                step: "03",
                title: "Service Complete",
                description: "Your mechanic arrives, fixes the issue, and you're back on the road. Pay securely after completion.",
              },
            ].map((item, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.1, duration: 0.5 }}
                className="relative text-center"
              >
                <div className="text-6xl font-extrabold text-primary/10 mb-4">
                  {item.step}
                </div>
                <h3 className="text-xl font-bold mb-2 text-foreground">{item.title}</h3>
                <p className="text-muted-foreground text-sm">{item.description}</p>
                {idx < 2 && (
                  <div className="hidden md:block absolute top-8 left-full w-full h-px bg-gradient-to-r from-primary/50 to-transparent -translate-x-1/2" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section className="py-16 lg:py-24 bg-card/50">
        <div className="container mx-auto px-4">
          <div className="text-center mb-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Our <span className="text-gradient">Services</span>
              </h2>
              <p className="text-muted-foreground max-w-2xl mx-auto">
                Comprehensive automotive services delivered by certified technicians. 
                Choose from our range of professional services.
              </p>
            </motion.div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {services.map((service, index) => (
              <ServiceCard key={service.id} {...service} index={index} />
            ))}
          </div>
        </div>
      </section>

      {/* About Our Service Section */}
      <section className="py-16 lg:py-24 bg-card/50">
        <div className="container mx-auto px-4">
          <div className="max-w-6xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                About <span className="text-gradient">Our Service</span>
              </h2>
              <p className="text-muted-foreground max-w-3xl mx-auto text-lg">
                Call A Mechanic is a new era mobile service provider platform that allows a service provider (the mechanic) to come to a pinpointed location where the client needs service to their vehicle — with minimal hassle for the client and effective solutions from our experienced, certified service providers with very fast response time to cater to all your vehicle needs.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* The Service Provider */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.1 }}
                className="glass p-8 rounded-2xl"
              >
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <Wrench className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-bold mb-4 text-foreground">The Service Provider</h3>
                <p className="text-muted-foreground">
                  Our mechanics are well equipped and properly exposed to deal with issues for both diesel and petrol engines on site. With quick response time, we come to you in minutes and get you back on track. We are equipped with modern diagnostic scan tools and proper tools to guide on troubleshooting and fixing the issue. Our priority is to offer transparent and clean solutions for your vehicle.
                </p>
              </motion.div>

              {/* Our Work */}
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.2 }}
                className="glass p-8 rounded-2xl"
              >
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                  <Car className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-bold mb-4 text-foreground">🛠 Our Work</h3>
                <p className="text-muted-foreground">
                  We work on all vehicles from Toyota, Nissan, Mitsubishi, Subaru, Volvo, BMW, Peugeot, Ford, Fiat, Mercedes — from major service to small services like a jump start to major problems like electrical issues in newer models that require polished craftsmanship.
                </p>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us Section */}
      <section className="py-16 lg:py-24">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="max-w-4xl mx-auto text-center"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-6">
              💫 Why <span className="text-gradient">Choose Us</span>
            </h2>
            <p className="text-lg text-muted-foreground mb-8">
              Breakdowns happen at the worst of times — at times when your garage is miles away, at the most inconvenient of times when you have to make it to a meeting or a business lunch, or just a chill day with friends and you don't have anyone to call for assistance.
            </p>
            <p className="text-xl text-foreground font-medium">
              Call on us — we bring the garage to you and give you peace of mind to go about your activities with ease. So you can relax knowing we've got you covered.
            </p>
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 lg:py-24 bg-gradient-card">
        <div className="container mx-auto px-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="relative rounded-3xl overflow-hidden"
          >
            <div className="absolute inset-0 bg-primary/5" />
            <div className="relative p-8 lg:p-16 text-center">
              <h2 className="text-3xl md:text-4xl font-bold mb-4">
                Need Help <span className="text-gradient">Right Now?</span>
              </h2>
              <p className="text-muted-foreground max-w-xl mx-auto mb-8">
                Don't wait. Our emergency response team is standing by 24/7 to help you get back on the road.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Button variant="hero" size="xl" asChild>
                  <Link to="/request?service=emergency">
                    Emergency Request
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Link>
                </Button>
                <Button variant="outline" size="xl" asChild>
                  <a href="tel:+254729219485">
                    <Phone className="w-5 h-5 mr-2" />
                    +254 729 219485
                  </a>
                </Button>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Index;

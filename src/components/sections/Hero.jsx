const Hero = () => {
  return (
    <section className="min-h-screen flex items-center justify-center bg-gradient-to-r from-slate-500 to-purple-600 text-white">
      <div className="text-center">
        <h1 className="text-5xl font-bold mb-4 bg-custom-blue">John Doe</h1>
        <p className="text-xl mb-8">Frontend Developer & UI Designer</p>
        <button className="bg-white text-blue-600 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100 transition">
          View My Work
        </button>
      </div>
    </section>
  );
};

export default Hero;

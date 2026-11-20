"use client";
import { useState, useEffect } from 'react';
import { ShoppingCart, Menu, X } from 'lucide-react';
import Container from './Container';
import Link from 'next/link';
import { auth } from '@/firebase/config';
import { onAuthStateChanged } from 'firebase/auth';


function useSmoothScroll() {
    const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
        if (href.startsWith('/#')) return;
        if (!href.startsWith('#')) return;
        e.preventDefault();
        const target = document.querySelector(href);
        if (!target) return;
        const navbarHeight = 80;
        const top = target.getBoundingClientRect().top + window.scrollY - navbarHeight;
        window.scrollTo({ top, behavior: 'smooth' });
    };
    return handleNavClick;
}

export default function Navbar() {
    const [isOpen, setIsOpen] = useState(false);
    const handleNavClick = useSmoothScroll();
    const [user, setUser] = useState<{ displayName?: string | null } | null>(null);
    const links = [
        { label: 'Inicio', href: '/#inicio' },
        { label: 'Bicicletas', href: '/#coleccion' },
        { label: 'Catálogo', href: '/productos' },
        { label: 'Taller', href: '/#servicios' },
        { label: 'Visítanos', href: '/#contacto' },
    ];

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
            setUser(currentUser);
        });
        return () => unsubscribe();
    }, []);


    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setIsOpen(false);
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, []);

    useEffect(() => {
        document.body.style.overflow = isOpen ? 'hidden' : '';
        return () => { document.body.style.overflow = ''; };
    }, [isOpen]);

    const handleMobileNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
        setIsOpen(false);
        handleNavClick(e, href);
    };

    return (
        <>
            <header className="site-header fixed top-0 left-0 w-full z-50 py-3 transition-all duration-300">
            <Container>
                <nav className="site-nav w-full py-3 px-5 md:px-7 flex items-center justify-between border border-white/10 bg-black/65 backdrop-blur-xl rounded-sm">

                    <Link href="/#inicio" className="site-brand"><span className="site-brand-mark"><span /></span><span>EL PEDALAZO<small>PITALITO · HUILA</small></span></Link>

                    {/* Links — solo desktop (≥1201px) */}
                    <div className='hidden min-[1201px]:flex text-xs gap-x-7 uppercase font-semibold'>
                        {links.map(({ label, href }) => (
                            <a
                                key={label}
                                href={href}
                                onClick={(e) => { handleNavClick(e, href); setIsOpen(false); }}
                                className='site-nav-link hover:text-pedal-primary-glow transition-colors cursor-pointer'
                            >
                                {label}
                            </a>
                        ))}
                    </div>

                    <div className='flex items-center gap-x-3'>
                        {/* Iconos desktop */}
                        <div className='hidden min-[1201px]:flex items-center gap-x-3'>
                            <Link href="/carrito" aria-label="Carrito" title="Carrito" className='flex items-center justify-center hover:text-pedal-primary-glow transition-colors cursor-pointer border border-white/20 p-2'>
                                <ShoppingCart />
                            </Link>


                        </div>

                        {/* Mobile navigation toggle */}
                        <button
                            onClick={() => setIsOpen((open) => !open)}
                            className='flex min-[1201px]:hidden hover:text-pedal-primary-glow transition-colors cursor-pointer border border-white/20 p-2'
                            aria-label={isOpen ? "Cerrar menú" : "Abrir menú"}
                            aria-expanded={isOpen}
                        >
                            {isOpen ? <X size={22} /> : <Menu size={22} />}
                        </button>


                    </div>
                </nav>
            </Container>

            {/* Overlay */}
            <div
                className={`min-[1201px]:hidden fixed inset-0 z-40 bg-black/80 backdrop-blur-sm transition-opacity duration-300
                    ${isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
                onClick={() => setIsOpen(false)}
            />

            {/* Sidebar: 75% en móvil, 50% desde sm hasta 1200px */}
            <div
                aria-hidden={!isOpen}
                className={`min-[1201px]:hidden fixed inset-y-0 right-0 z-50 w-[75%] sm:w-[50%] bg-pedal-bgMain border-l border-pedal-primary-glow/20
                    flex flex-col p-8 gap-8 shadow-2xl
                    transition-transform duration-300 ease-in-out
                    ${isOpen ? 'translate-x-0' : 'translate-x-full'}`}
            >
                <div className='flex items-center justify-between border-b border-pedal-primary-glow/20 pb-4'>
                    <Link href="/#inicio" className="site-brand"><span className="site-brand-mark"><span /></span><span>EL PEDALAZO<small>PITALITO · HUILA</small></span></Link>
                    <button
                        onClick={() => setIsOpen(false)}
                        className='hover:scale-110 transition-transform border border-white/30 rounded-full p-2'
                        aria-label="Cerrar menú"
                    >
                        <X size={20} />
                    </button>
                </div>

                <nav className='flex text-white flex-col gap-y-5 uppercase font-semibold tracking-wide text-lg'>
                    {links.map(({ label, href }) => (
                        <a
                            key={label}
                            href={href}
                            onClick={(e) => handleMobileNavClick(e, href)}
                            className='hover:text-pedal-primary-glow hover:translate-x-1 transition-all cursor-pointer'
                        >
                            {label}
                        </a>
                    ))}
                </nav>

                <div className='mt-auto mb-8 flex items-center gap-x-4 border-t border-pedal-primary-glow/20 pt-6'>
                    <span className="flex items-center gap-2 text-sm text-white/60">{user?.displayName || "El Pedalazo"}</span>

                    <Link
                        href="/carrito"
                        onClick={() => setIsOpen(false)}
                        className='flex items-center justify-center hover:scale-110 transition-transform cursor-pointer border border-white/30 rounded-full p-2'
                        aria-label="Carrito"
                    >
                        <ShoppingCart size={20} />
                    </Link>
                </div>
            </div>

            </header>

        </>
    );
}
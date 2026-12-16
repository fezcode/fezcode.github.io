import StudioShapes from '../../components/studio/StudioShapes';
import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  MapPinIcon,
} from '@phosphor-icons/react';
import { aboutData } from '../about-views/aboutData';
import { StudioStamp } from '../../components/studio';
import Seo from '../../components/Seo';
import '../../styles/Studio.css';

const StudioAboutView = () => {
  const { profile, experience, skills, traits, stats, publications } =
    aboutData;
  const nameParts = profile.name.split(' ');
  const interests = [traits.hobby, traits.tool, traits.gaming];
  const habits = [traits.superpower, traits.warStory, traits.kryptonite];
  return (
    <div className="std-root std-about">
      <Seo
        title={`${profile.name} | About | Fezcodex`}
        description={`${profile.role}. ${profile.tagline.replaceAll('~', '')}`}
      />
      <div className="std-page">
        <div className="flex items-center justify-between gap-5 mb-12">
          <Link className="std-link" to="/">
            <ArrowLeftIcon size={16} />
            Back to the codex
          </Link>
        </div>
        <header className="std-about-hero">
          <div>
            <p className="std-eyebrow">The person behind the codex</p>
            <h1 className="std-about-name">
              {nameParts.slice(0, -1).join(' ')}
              <br />
              <span>{nameParts.at(-1)}.</span>
            </h1>
            <p className="std-about-role">{profile.role}</p>
            <p className="std-intro">{profile.tagline.replaceAll('~', '')}</p>
            <p className="std-label inline-flex items-center gap-2 mt-5">
              <MapPinIcon size={15} />
              {profile.location}
            </p>
            <p className="std-stats mt-4">
              {stats.map(({ label, value, unit }) => (
                <span key={label}>
                  <strong>{value}</strong> {unit ? `${unit} · ` : ''}
                  {label}
                </span>
              ))}
            </p>
            <div className="flex flex-wrap items-center gap-5 mt-8">
              <Link className="std-btn std-btn-primary" to="/projects">
                Explore my work
                <ArrowUpRightIcon size={17} />
              </Link>
              <Link className="std-link" to="/blog">
                Read the blog
                <ArrowUpRightIcon size={17} />
              </Link>
            </div>
          </div>
          <div className="std-about-insignia" aria-hidden="true">
            <StudioShapes />
            <span className="std-about-monogram">asb.</span>
            <span className="std-label std-about-insignia-caption">
              ENGINEER · MAKER · EXPLORER
            </span>
          </div>
        </header>

        <section
          className="std-section std-about-introduction"
          aria-labelledby="studio-about-intro"
        >
          <div>
            <p className="std-eyebrow mb-3">01 / A LITTLE CONTEXT</p>
            <h2 id="studio-about-intro">
              Systems with purpose.
              <br />
              Room for curiosity.
            </h2>
          </div>
          <div className="std-prose">
            <p>
              I build reliable software, from distributed systems and cloud
              infrastructure to small tools for everyday life. My work has taken
              me through smart cities, critical infrastructure, security, and
              device management.
            </p>
            <p>
              Fezcodex is where that engineering meets everything else:
              independent projects, notes, music, games, and ideas worth
              following.
            </p>
            <StudioStamp>Always in progress</StudioStamp>
          </div>
        </section>

        <section
          className="std-section"
          aria-labelledby="studio-about-experience"
        >
          <div className="std-section-head">
            <h2 id="studio-about-experience">Selected experience</h2>
            <span className="std-label">02 / THE WORK SO FAR</span>
          </div>
          <div className="std-about-career">
            {experience.map((entry) => (
              <article
                className="std-about-job"
                key={`${entry.company}-${entry.period}`}
              >
                <p className="std-label">{entry.period}</p>
                <div>
                  <p className="std-eyebrow mb-2">{entry.company}</p>
                  <h3>{entry.role}</h3>
                  <p className="std-muted mt-3">{entry.desc}</p>
                </div>
                <span className="std-badge self-start">{entry.type}</span>
              </article>
            ))}
          </div>
        </section>

        <section className="std-about-two-col std-section">
          <div>
            <div className="std-section-head">
              <h2>Tools I think with</h2>
              <span className="std-label">03 / PRACTICE</span>
            </div>
            <div className="std-about-skills">
              {skills.map(({ name, icon: Icon, type }) => (
                <div key={name} className="std-about-skill">
                  <Icon size={19} className="std-accent" />
                  <span>{name}</span>
                  <span className="std-label">{type}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="std-about-education">
            <traits.education.icon
              size={35}
              weight="light"
              className="std-accent mb-6"
            />
            <p className="std-eyebrow mb-3">Education</p>
            <h2>{traits.education.title}</h2>
            <p className="std-muted mt-5">{traits.education.desc}</p>
            <Link to="/reading" className="std-link mt-7">
              Still learning. Always reading.
              <ArrowUpRightIcon size={16} />
            </Link>
          </div>
        </section>

        <section className="std-section" aria-labelledby="studio-about-habits">
          <div className="std-section-head">
            <h2 id="studio-about-habits">How I work</h2>
            <span className="std-label">04 / HABITS</span>
          </div>
          <div className="std-about-interests">
            {habits.map(({ title, desc, icon: Icon }) => (
              <article key={title} className="std-card">
                <Icon size={28} weight="light" className="std-accent mb-5" />
                <h3>{title}</h3>
                <p className="std-muted mt-3">{desc}</p>
              </article>
            ))}
          </div>
        </section>

        <section
          className="std-section"
          aria-labelledby="studio-about-publications"
        >
          <div className="std-section-head">
            <h2 id="studio-about-publications">Publications</h2>
            <span className="std-label">05 / RESEARCH</span>
          </div>
          <div className="std-about-career">
            {publications.map((paper) => (
              <article className="std-about-job" key={paper.url}>
                <p className="std-label">{paper.year}</p>
                <div>
                  <h3>{paper.title}</h3>
                  <p className="std-muted mt-3">{paper.authors}</p>
                </div>
                <a
                  className="std-link self-start"
                  href={paper.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Read the paper
                  <ArrowUpRightIcon size={16} />
                </a>
              </article>
            ))}
          </div>
        </section>

        <section
          className="std-section"
          aria-labelledby="studio-about-interests"
        >
          <div className="std-section-head">
            <h2 id="studio-about-interests">Outside the terminal</h2>
            <span className="std-label">Away from the keyboard</span>
          </div>
          <div className="std-about-interests">
            {interests.map(({ title, desc, icon: Icon }) => (
              <article key={title} className="std-card">
                <Icon size={28} weight="light" className="std-accent mb-5" />
                <h3>{title}</h3>
                <p className="std-muted mt-3">{desc}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="std-section std-about-contact">
          <div>
            <p className="std-eyebrow mb-3">Keep in touch</p>
            <h2>
              Good things start
              <br />
              with a conversation.
            </h2>
          </div>
          <nav aria-label="Samil's links">
            {profile.links.map(({ label, url, icon: Icon }) => (
              <a
                key={label}
                href={url}
                className="std-row-link"
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon size={18} />
                <span className="flex-1">{label}</span>
                <ArrowUpRightIcon size={16} />
              </a>
            ))}
          </nav>
        </section>
        <div className="std-section-head mt-10">
          <Link to="/about/friends" className="std-link">
            Friends of the show ↗
          </Link>
          <Link to="/logs" className="std-link">
            Things worth keeping ↗
          </Link>
        </div>
      </div>
    </div>
  );
};

export default StudioAboutView;

import { useState } from 'react';
import { CheckCircle2, ChevronDown, Search } from 'lucide-react';
import { HELP_FAQ_ITEMS } from '../data/sampleCvs';

export function HelpSupportView() {
  const [searchTerm, setSearchTerm] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string | null>(HELP_FAQ_ITEMS[0].id);

  // Support form state
  const [topic, setTopic] = useState('CV Parsing & Formatting');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const filteredFaqs = HELP_FAQ_ITEMS.filter((item) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      item.question.toLowerCase().includes(q) ||
      item.answer.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (subject.trim().length < 4) {
      setFormError('Please enter a brief subject (at least 4 characters).');
      return;
    }
    if (details.trim().length < 12) {
      setFormError('Please include a bit more detail so our support team can assist you.');
      return;
    }
    setFormError(null);
    setSubmitted(true);
    setSubject('');
    setDetails('');
  };

  return (
    <div className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-10">
      <header className="max-w-2xl">
        <p className="text-xs font-medium text-[#235A84] mb-1.5">Documentation &amp; Support</p>
        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
          Help &amp; Support
        </h1>
        <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
          Answers on CV parsing accuracy, ATS scoring methodology, and how ceev prepares your
          career profile.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Searchable FAQ Accordion */}
        <section className="lg:col-span-7 space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <label htmlFor="faq-search" className="sr-only">
              Search frequently asked questions
            </label>
            <input
              id="faq-search"
              type="search"
              placeholder="Search help articles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#235A84]"
            />
          </div>

          <div className="bg-white rounded-xl border border-slate-200/80 divide-y divide-slate-100 overflow-hidden">
            {filteredFaqs.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No help articles matched &ldquo;{searchTerm}&rdquo;.
              </div>
            ) : (
              filteredFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      aria-expanded={isOpen}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50/60 transition-colors cursor-pointer"
                    >
                      <div>
                        <p className="text-[11px] font-medium text-slate-400">{faq.category}</p>
                        <p className="text-sm font-medium text-slate-900 mt-0.5">{faq.question}</p>
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180 text-[#235A84]' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-slate-600 leading-relaxed">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Right: Support Request Form */}
        <aside className="lg:col-span-5">
          <div className="bg-white rounded-xl border border-slate-200/80 p-6">
            <h2 className="text-sm font-semibold text-slate-900">Contact Support</h2>
            <p className="text-xs text-slate-500 mt-1">
              Have a parsing question or feature request? Send us a note.
            </p>

            {submitted ? (
              <div className="mt-5 p-4 rounded-lg bg-slate-50 border border-slate-200/80 space-y-2">
                <div className="flex items-center gap-2 text-sm font-medium text-[#1F7A5A]">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Support request submitted</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Thank you for reaching out. Our support team has received your message and will
                  follow up shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="text-xs font-medium text-[#235A84] hover:text-[#163B57] pt-1 cursor-pointer"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label htmlFor="support-topic" className="block text-xs font-medium text-slate-700 mb-1">
                    Topic
                  </label>
                  <select
                    id="support-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                  >
                    <option>CV Parsing &amp; Formatting</option>
                    <option>ATS Score Methodology</option>
                    <option>Account &amp; Privacy</option>
                    <option>Product Feedback</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="support-subject" className="block text-xs font-medium text-slate-700 mb-1">
                    Subject
                  </label>
                  <input
                    id="support-subject"
                    type="text"
                    placeholder="e.g. Question about two-column PDF parsing"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white"
                  />
                </div>

                <div>
                  <label htmlFor="support-details" className="block text-xs font-medium text-slate-700 mb-1">
                    Details
                  </label>
                  <textarea
                    id="support-details"
                    rows={4}
                    placeholder="Describe what you need help with..."
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 text-sm bg-white leading-relaxed"
                  />
                </div>

                {formError && (
                  <p role="alert" className="text-xs text-rose-700">
                    {formError}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-lg bg-[#235A84] hover:bg-[#1B496C] text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Submit Request
                </button>
              </form>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

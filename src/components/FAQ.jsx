import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

const faqs = [
  {
    question: "How accurate is the AI feedback?",
    answer:
      "Our AI has been trained on thousands of real interview scenarios and provides highly accurate feedback on communication skills, content quality, and overall performance. The system continuously learns and improves to provide more precise insights.",
  },
  {
    question: "Can I practice for technical roles?",
    answer:
      "Absolutely! IntervueAI supports technical interviews across multiple domains including software engineering, data science, product management, and more. We provide coding challenges, system design questions, and role-specific technical assessments.",
  },
  {
    question: "Is there a free version available?",
    answer:
      "Yes, we offer a free plan that includes 3 mock interviews per month with basic AI feedback. This is perfect for getting started and experiencing our platform before upgrading to unlock unlimited interviews and advanced features.",
  },
  {
    question: "What types of interviews can I practice?",
    answer:
      "You can practice behavioral interviews, technical interviews, case studies, situational questions, and industry-specific scenarios. Our platform covers interviews for various roles including software engineering, marketing, sales, consulting, and more.",
  },
  {
    question: "How does the AI interviewer work?",
    answer:
      "Our AI interviewer uses advanced natural language processing to conduct realistic interviews. It asks follow-up questions based on your responses, provides realistic scenarios, and adapts the difficulty level based on your performance and experience level.",
  },
  {
    question: "Can I use this on mobile devices?",
    answer:
      "Yes, IntervueAI is fully responsive and works seamlessly on all devices including smartphones, tablets, and desktops. You can practice interviews anywhere, anytime with the same high-quality experience.",
  },
  {
    question: "How long are the mock interview sessions?",
    answer:
      "Interview sessions typically range from 15-60 minutes depending on the type and your preferences. You can customize the duration and choose between quick practice sessions or comprehensive full-length interviews.",
  },
  {
    question: "Do you offer team or enterprise plans?",
    answer:
      "Yes, we offer enterprise solutions for companies, universities, and career centers. These plans include team management, bulk licensing, custom branding, and dedicated support. Contact our sales team for custom pricing.",
  },
];

const FAQ = () => {
  const [openIndex, setOpenIndex] = useState(null);

  const toggleFAQ = (index) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <h2 className="text-2xl md:text-3xl font-bold text-center mb-3">
        Frequently Asked <span className="text-blue-600">Questions</span>
      </h2>
      <p className="text-center text-gray-600 mb-8">
        Have questions? We’ve got answers. Can’t find what you’re looking for?
        Contact our support team.
      </p>

      <div className="space-y-4">
        {faqs.map((faq, index) => (
          <div
            key={index}
            className="border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition duration-200 bg-white"
          >
            <button
              onClick={() => toggleFAQ(index)}
              className="w-full flex justify-between items-center px-5 py-4 text-left"
            >
              <span className="font-medium text-gray-900">{faq.question}</span>
              <ChevronDown
                className={`w-5 h-5 text-gray-600 transition-transform ${
                  openIndex === index ? "rotate-180" : ""
                }`}
              />
            </button>

            <div
              className={`overflow-hidden transition-all duration-300 ${
                openIndex === index ? "max-h-40 md:max-h-52" : "max-h-0"
              }`}
            >
              <p className="px-5 pb-4 text-gray-600 text-sm md:text-base leading-relaxed">
                {faq.answer}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default FAQ;

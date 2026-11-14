import React from 'react';
import { CreditCard, Tag, Gift } from 'lucide-react';

const OffersSection = () => {
  return (
    <div className="my-8">
      <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-4">
        Applicable Offers & Discounts
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Offer 1 */}
        <div className="flex items-start gap-3 bg-amber-50/70 p-4 border-2 border-dashed border-amber-300 rounded-xl">
          <div className="w-10 h-10 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-gray-800">Visa Stream & Cinema Discount</h4>
            <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
              Get 50% instant discount up to INR 150 on all Visa & RuPay credit cards on BookMyShow Stream & Cinema halls.
            </p>
            <span className="inline-block mt-2 text-[10px] font-bold text-amber-800 bg-amber-200/60 px-2 py-0.5 rounded">
              CODE: VISAPASS50
            </span>
          </div>
        </div>

        {/* Offer 2 */}
        <div className="flex items-start gap-3 bg-emerald-50/70 p-4 border-2 border-dashed border-emerald-300 rounded-xl">
          <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-gray-800">CinePass Film Club Pass</h4>
            <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
              Buy 1 Ticket and get the 2nd Ticket free on select weekend IMAX and 4DX shows across metro cinemas.
            </p>
            <span className="inline-block mt-2 text-[10px] font-bold text-emerald-800 bg-emerald-200/60 px-2 py-0.5 rounded">
              CODE: BOGOIMAX
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OffersSection;

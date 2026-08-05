function com_orders()
{
   pn_com++;
   if(pn_com >= pmax)
   {
      pn_com = 0;
   }
   var _loc2_ = pn_com;
   if(people[_loc2_].col == user_col)
   {
      return undefined;
   }
   if(people[_loc2_].stat != PS_SIT)
   {
      return undefined;
   }
   if(people[_loc2_].donothing < 400)
   {
      return undefined;
   }
   var _loc1_ = undefined;
   var _loc3_ = people[_loc2_].col;
   var _loc9_ = 0;
   var _loc8_ = 0;
   var _loc11_ = people[_loc2_].hp != people[_loc2_].mhp ? 0 : 1;
   var _loc5_ = 999;
   _loc1_ = 0;
   for(; _loc1_ < areamax; _loc1_ = _loc1_ + 1)
   {
      acol = area[_loc1_].col;
      if(_loc11_)
      {
         if(acol == _loc3_)
         {
            continue;
         }
         if(area[_loc1_].areatype == 1 && player[acol].exist == 0)
         {
            continue;
         }
         if(top >= 0 && _loc3_ != top && acol != top)
         {
            continue;
         }
      }
      else if(acol != _loc3_ || area[_loc1_].areatype == 2)
      {
         continue;
      }
      var _loc7_ = area[_loc1_].bx;
      var _loc6_ = area[_loc1_].by;
      var _loc4_ = Math.abs(_loc7_ - people[_loc2_].bx) + Math.abs(_loc6_ - people[_loc2_].by);
      _loc4_ += Math.random() * 4;
      if(_loc5_ > _loc4_)
      {
         _loc5_ = _loc4_;
         _loc9_ = _loc7_;
         _loc8_ = _loc6_;
      }
   }
   if(_loc5_ < 999)
   {
      start_walk(_loc2_,_loc9_,_loc8_,-1);
      people[_loc2_].donothing = 0;
      return undefined;
   }
   var _loc10_ = -1;
   _loc5_ = 999;
   _loc1_ = 0;
   while(_loc1_ < pmax)
   {
      if(people[_loc1_].stat > PS_DEAD)
      {
         if(people[_loc1_].col != _loc3_)
         {
            if(!(top >= 0 && _loc3_ != top && people[_loc1_].col != top))
            {
               _loc7_ = people[_loc1_].cx;
               _loc6_ = people[_loc1_].cy;
               _loc4_ = Math.abs(_loc7_ - people[_loc2_].cx) + Math.abs(_loc6_ - people[_loc2_].cy);
               _loc4_ += Math.random() * 4;
               if(_loc5_ > _loc4_)
               {
                  _loc5_ = _loc4_;
                  _loc9_ = _loc7_;
                  _loc8_ = _loc6_;
                  _loc10_ = _loc1_;
               }
            }
         }
      }
      _loc1_ = _loc1_ + 1;
   }
   if(_loc10_ >= 0)
   {
      start_walk(_loc2_,0,0,_loc10_);
      people[_loc2_].donothing = 0;
      return undefined;
   }
}
pn_com = 0;

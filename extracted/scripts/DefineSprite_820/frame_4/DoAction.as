stop();
_alpha = 100;
onEnterFrame = function()
{
   _alpha = _alpha - 10;
   if(_alpha <= -100)
   {
      delete onEnterFrame;
      _parent.after_load();
   }
};

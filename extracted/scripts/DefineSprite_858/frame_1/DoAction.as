function init_pos(mosx, mosy)
{
   start_x = end_x = x1 = x2 = mosx;
   start_y = end_y = y1 = y2 = mosy;
}
function appear_rect()
{
   _visible = true;
   x1 = start_x;
   y1 = start_y;
   x2 = end_x;
   y2 = end_y;
   if(x1 > x2)
   {
      var _loc1_ = x1;
      x1 = x2;
      x2 = _loc1_;
   }
   if(y1 > y2)
   {
      _loc1_ = y1;
      y1 = y2;
      y2 = _loc1_;
   }
   _X = x1;
   _Y = y1;
   _width = x2 - x1;
   _height = y2 - y1;
}
stop();
_visible = false;
var start_x;
var start_y;
var end_x;
var end_y;
var x1;
var y1;
var x2;
var y2;

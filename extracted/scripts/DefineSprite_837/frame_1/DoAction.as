n = Number(this._name.slice(6));
mcPeople.gotoAndStop(1 + n);
pname = ["Black","Green","Yellow","Purple"];
tf.text = pname[n];
bt.onRelease = function()
{
   _parent.click_button(n);
};
